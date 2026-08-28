import React, { useState, useMemo } from 'react';
import { 
  BarChart3, Clock, CheckCircle2, AlertTriangle, ShieldCheck, 
  HelpCircle, Download, Headphones, GitPullRequest, PackageCheck, 
  FileText, Sparkles, Filter, RefreshCw, ChevronRight, Layers, ArrowUpRight, Flame,
  Settings, Sliders
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { 
  calculateServiceRequestKPI, 
  calculateProjectAccomplishment, 
  calculateDeliverableKPI, 
  calculateChangeRequestKPI, 
  calculateDocumentApprovalKPI,
  generateKPICalculationAudit,
  formatDurationHuman
} from '../services/kpiCalculationEngine';
import { generateAIOperationalInsights } from '../services/aiAnalyticsService';
import { KPICalculationDetailModal } from '../components/modals/KPICalculationDetailModal';
import { RawDataExportModal } from '../components/modals/RawDataExportModal';
import { KPICalculationAudit } from '../types';

export const KPIDashboardView: React.FC<{
  onOpenNewSR?: () => void;
  onOpenNewCR?: () => void;
  onOpenNewDeliverable?: () => void;
  onNavigateToConfig?: () => void;
}> = ({
  onOpenNewSR,
  onOpenNewCR,
  onOpenNewDeliverable,
  onNavigateToConfig
}) => {
  const { 
    serviceRequests, 
    projects, 
    tasks, 
    deliverables, 
    changeRequests, 
    requirementDocuments, 
    documentApprovalHistories,
    genericStatusHistories,
    users,
    categories,
    kpiConfigurations
  } = useApp();

  // Global Filter State
  const [selectedPeriod, setSelectedPeriod] = useState<'month' | 'q3' | 'ytd' | 'all'>('all');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');

  // Modal State
  const [activeAuditMetric, setActiveAuditMetric] = useState<KPICalculationAudit | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // Filtered Datasets
  const filteredProjects = useMemo(() => {
    return projects.filter(p => {
      if (selectedProjectId !== 'all' && p.id !== selectedProjectId) return false;
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      return true;
    });
  }, [projects, selectedProjectId, selectedCategory]);

  const filteredTasks = useMemo(() => {
    return tasks.filter(t => {
      if (selectedProjectId !== 'all' && t.projectId !== selectedProjectId) return false;
      return true;
    });
  }, [tasks, selectedProjectId]);

  const filteredSRs = useMemo(() => {
    return serviceRequests.filter(sr => {
      if (selectedProjectId !== 'all' && sr.projectId !== selectedProjectId) return false;
      if (selectedDepartment !== 'all' && sr.department !== selectedDepartment) return false;
      return true;
    });
  }, [serviceRequests, selectedProjectId, selectedDepartment]);

  const filteredDeliverables = useMemo(() => {
    return deliverables.filter(d => {
      if (selectedProjectId !== 'all' && d.projectId !== selectedProjectId) return false;
      return true;
    });
  }, [deliverables, selectedProjectId]);

  const filteredCRs = useMemo(() => {
    return changeRequests.filter(cr => {
      if (selectedProjectId !== 'all' && cr.projectId !== selectedProjectId) return false;
      return true;
    });
  }, [changeRequests, selectedProjectId]);

  const filteredDocs = useMemo(() => {
    return requirementDocuments.filter(doc => {
      if (selectedProjectId !== 'all' && doc.projectId !== selectedProjectId) return false;
      return true;
    });
  }, [requirementDocuments, selectedProjectId]);

  // Dynamic Master KPI Definitions from Registry
  const srConfig = useMemo(() => kpiConfigurations.find(c => c.kpiCode === 'SR-001'), [kpiConfigurations]);
  const prjConfig = useMemo(() => kpiConfigurations.find(c => c.kpiCode === 'PRJ-001'), [kpiConfigurations]);
  const delConfig = useMemo(() => kpiConfigurations.find(c => c.kpiCode === 'DEL-001'), [kpiConfigurations]);
  const crConfig = useMemo(() => kpiConfigurations.find(c => c.kpiCode === 'CR-001'), [kpiConfigurations]);
  const docConfig = useMemo(() => kpiConfigurations.find(c => c.kpiCode === 'DOC-001'), [kpiConfigurations]);
  const reqConfig = useMemo(() => kpiConfigurations.find(c => c.kpiCode === 'REQ-001'), [kpiConfigurations]);

  // KPI Calculations
  const srKPI = useMemo(() => calculateServiceRequestKPI(filteredSRs), [filteredSRs]);
  const deliverableKPI = useMemo(() => calculateDeliverableKPI(filteredDeliverables), [filteredDeliverables]);
  const crKPI = useMemo(() => calculateChangeRequestKPI(filteredCRs), [filteredCRs]);
  const docApprovalKPI = useMemo(() => calculateDocumentApprovalKPI(filteredDocs, documentApprovalHistories), [filteredDocs, documentApprovalHistories]);

  // Overall Portfolio Accomplishment Score
  const accomplishmentScores = useMemo(() => {
    return filteredProjects.map(p => 
      calculateProjectAccomplishment(p, filteredTasks, p.milestones || [], filteredDeliverables, filteredCRs, filteredDocs)
    );
  }, [filteredProjects, filteredTasks, filteredDeliverables, filteredCRs, filteredDocs]);

  const avgAccomplishmentScore = accomplishmentScores.length > 0
    ? Math.round(accomplishmentScores.reduce((sum, s) => sum + s.accomplishmentScore, 0) / accomplishmentScores.length)
    : 100;

  // AI Operational Insights (strictly derived from operational data + calculations)
  const aiInsights = useMemo(() => {
    return generateAIOperationalInsights(
      filteredProjects,
      filteredTasks,
      filteredProjects.flatMap(p => p.milestones || []),
      filteredDeliverables,
      filteredCRs,
      filteredDocs,
      documentApprovalHistories,
      filteredSRs,
      users
    );
  }, [filteredProjects, filteredTasks, filteredDeliverables, filteredCRs, filteredDocs, documentApprovalHistories, filteredSRs, users]);

  // Unique departments for filter
  const departments = useMemo(() => {
    const set = new Set<string>();
    serviceRequests.forEach(sr => {
      if (sr.department) set.add(sr.department);
    });
    return Array.from(set);
  }, [serviceRequests]);

  const handleInspectCalculation = (metricId: string) => {
    const audit = generateKPICalculationAudit(
      metricId,
      {
        serviceRequests: filteredSRs,
        projects: filteredProjects,
        tasks: filteredTasks,
        deliverables: filteredDeliverables,
        changeRequests: filteredCRs,
        requirements: filteredDocs,
        approvalHistories: documentApprovalHistories
      }
    );
    if (audit) {
      setActiveAuditMetric(audit);
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      
      {/* Header & Global Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">
                Enterprise KPI & Performance Command Center
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Dynamic, 100% auditable KPIs derived deterministically from operational raw data events.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onNavigateToConfig && (
            <button
              onClick={onNavigateToConfig}
              className="px-3.5 py-2 rounded-xl bg-slate-850 hover:bg-slate-800 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <Sliders className="w-3.5 h-3.5 text-amber-400" />
              <span>KPI Master Config</span>
            </button>
          )}

          <button
            onClick={() => setIsExportModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-slate-850 hover:bg-slate-800 text-slate-200 border border-slate-750 text-xs font-semibold flex items-center gap-2 transition-colors shadow-sm"
          >
            <Download className="w-4 h-4 text-amber-400" />
            <span>Export Raw Data</span>
          </button>

          {onOpenNewSR && (
            <button
              onClick={onOpenNewSR}
              className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-cyan-500/20"
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>New Request</span>
            </button>
          )}

          {onOpenNewCR && (
            <button
              onClick={onOpenNewCR}
              className="px-3.5 py-2 rounded-xl bg-violet-500 hover:bg-violet-400 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-violet-500/20"
            >
              <GitPullRequest className="w-3.5 h-3.5" />
              <span>New CR</span>
            </button>
          )}
        </div>
      </div>

      {/* Global Filter Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 backdrop-blur-md flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1.5 font-mono text-[10px]">
            <Filter className="w-3.5 h-3.5 text-amber-400" />
            <span>Filters:</span>
          </span>

          {/* Project Filter */}
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-850 border border-slate-750 text-slate-200 focus:outline-none focus:border-amber-500 text-xs font-medium"
          >
            <option value="all">All Projects ({projects.length})</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.code}: {p.name}</option>
            ))}
          </select>

          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-850 border border-slate-750 text-slate-200 focus:outline-none focus:border-amber-500 text-xs font-medium"
          >
            <option value="all">All Categories</option>
            {categories.map(c => (
              <option key={c.id} value={c.code}>{c.name}</option>
            ))}
          </select>

          {/* Department Filter */}
          <select
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-850 border border-slate-750 text-slate-200 focus:outline-none focus:border-amber-500 text-xs font-medium"
          >
            <option value="all">All Departments</option>
            {departments.map(d => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>

        {/* Audit Guarantee Badge */}
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-mono">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Operational Event Sourced</span>
        </div>
      </div>

      {/* KPI TOP EXECUTIVE SUMMARY CARDS (6 TARGET KPIS) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        
        {/* KPI CARD 1: Service Request SLA */}
        <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 relative overflow-hidden flex flex-col justify-between hover:border-cyan-500/40 transition-all group">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5 font-mono">
                <Headphones className="w-4 h-4" />
                <span>1. Service Request KPI</span>
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                srKPI.slaAchievementRate >= 95 ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
              }`}>
                {srKPI.slaAchievementRate}% SLA
              </span>
            </div>

            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-mono font-bold text-white tracking-tight">{srKPI.slaAchievementRate}%</span>
                <span className="text-xs text-slate-400 font-mono">Achievement (Target ≥95%)</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {srKPI.totalRequests} Total • {srKPI.openRequests} Open • {srKPI.closedRequests + srKPI.resolvedRequests} Resolved
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-[11px]">
              <div>
                <span className="text-slate-500 block">Avg Response</span>
                <span className="font-mono font-bold text-slate-200">{srKPI.avgResponseTimeHours} hrs</span>
              </div>
              <div>
                <span className="text-slate-500 block">Avg Resolution</span>
                <span className="font-mono font-bold text-slate-200">{srKPI.avgResolutionTimeHours} hrs</span>
              </div>
            </div>
          </div>

          <div className="pt-4 mt-3 border-t border-slate-800/80 flex items-center justify-between">
            <span className="text-[10px] text-slate-500 font-mono">{srKPI.slaBreachCount} Breaches</span>
            <button
              onClick={() => handleInspectCalculation('service_request_sla')}
              className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition-colors"
            >
              <span>View Calculation</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* KPI CARD 2: AI Project Accomplishment */}
        <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 relative overflow-hidden flex flex-col justify-between hover:border-amber-500/40 transition-all group">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5 font-mono">
                <Sparkles className="w-4 h-4" />
                <span>2. Project Accomplishment</span>
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                avgAccomplishmentScore >= 85 ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' :
                avgAccomplishmentScore >= 65 ? 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30' : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
              }`}>
                Score: {avgAccomplishmentScore}/100
              </span>
            </div>

            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-mono font-bold text-white tracking-tight">{avgAccomplishmentScore}</span>
                <span className="text-xs text-slate-400 font-mono">/ 100 Portfolio Index</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Derived from tasks ({filteredTasks.filter(t => t.status === 'DONE').length}/{filteredTasks.length}), deliverables & milestones
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-[11px]">
              <div>
                <span className="text-slate-500 block">Tasks</span>
                <span className="font-mono font-bold text-slate-200">
                  {filteredTasks.length > 0 ? Math.round((filteredTasks.filter(t => t.status === 'DONE').length / filteredTasks.length) * 100) : 100}%
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Deliverables</span>
                <span className="font-mono font-bold text-slate-200">{deliverableKPI.completionRate}%</span>
              </div>
              <div>
                <span className="text-slate-500 block">Open CRs</span>
                <span className="font-mono font-bold text-amber-300">{crKPI.pendingCR}</span>
              </div>
            </div>
          </div>

          <div className="pt-4 mt-3 border-t border-slate-800/80 flex items-center justify-between">
            <span className="text-[10px] text-slate-500 font-mono">Deterministic Raw Model</span>
            <button
              onClick={() => handleInspectCalculation('project_accomplishment_score')}
              className="text-[11px] font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 transition-colors"
            >
              <span>View Calculation</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* KPI CARD 3: Project Deliverables */}
        <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 relative overflow-hidden flex flex-col justify-between hover:border-emerald-500/40 transition-all group">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5 font-mono">
                <PackageCheck className="w-4 h-4" />
                <span>3. Project Deliverables</span>
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                deliverableKPI.onTimePercentage >= 90 ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
              }`}>
                {deliverableKPI.onTimePercentage}% On-Time
              </span>
            </div>

            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-mono font-bold text-white tracking-tight">{deliverableKPI.onTimePercentage}%</span>
                <span className="text-xs text-slate-400 font-mono">On-Time (Baseline Comm.)</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {deliverableKPI.acceptedDeliverables} Accepted • {deliverableKPI.underReviewDeliverables} In Review • {deliverableKPI.totalDeliverables} Total
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-[11px]">
              <div>
                <span className="text-slate-500 block">Acceptance Rate</span>
                <span className="font-mono font-bold text-slate-200">{deliverableKPI.acceptanceRate}%</span>
              </div>
              <div>
                <span className="text-slate-500 block">Avg Delay</span>
                <span className="font-mono font-bold text-amber-300">{deliverableKPI.avgDeliveryDelayDays} days</span>
              </div>
            </div>
          </div>

          <div className="pt-4 mt-3 border-t border-slate-800/80 flex items-center justify-between">
            <span className="text-[10px] text-slate-500 font-mono">{deliverableKPI.acceptedDeliverables}/{deliverableKPI.totalDeliverables} Completed</span>
            <button
              onClick={() => handleInspectCalculation('on_time_deliverables')}
              className="text-[11px] font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors"
            >
              <span>View Calculation</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* KPI CARD 4: Change Request Velocity */}
        <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 relative overflow-hidden flex flex-col justify-between hover:border-violet-500/40 transition-all group">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-violet-400 uppercase tracking-wider flex items-center gap-1.5 font-mono">
                <GitPullRequest className="w-4 h-4" />
                <span>4. Change Requests (CR)</span>
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold border bg-violet-500/15 text-violet-400 border-violet-500/30">
                {crKPI.approvalRate}% Approved
              </span>
            </div>

            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-mono font-bold text-white tracking-tight">{(crKPI.avgApprovalTimeHours / 9).toFixed(1)}d</span>
                <span className="text-xs text-slate-400 font-mono">Avg Approval ({crKPI.avgApprovalTimeHours}h)</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {crKPI.totalCR} Total CRs • {crKPI.approvedCR} Approved • {crKPI.implementedCR} Implemented
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-[11px]">
              <div>
                <span className="text-slate-500 block">Total Cost Impact</span>
                <span className="font-mono font-bold text-slate-200">Rp {(crKPI.totalCostImpact / 1000000).toFixed(0)}M</span>
              </div>
              <div>
                <span className="text-slate-500 block">Timeline Impact</span>
                <span className="font-mono font-bold text-amber-300">+{crKPI.totalTimelineImpactDays} days</span>
              </div>
            </div>
          </div>

          <div className="pt-4 mt-3 border-t border-slate-800/80 flex items-center justify-between">
            <span className="text-[10px] text-slate-500 font-mono">{crKPI.pendingCR} Pending CAB</span>
            <button
              onClick={() => handleInspectCalculation('change_request_approval_time')}
              className="text-[11px] font-bold text-violet-400 hover:text-violet-300 flex items-center gap-1 transition-colors"
            >
              <span>View Calculation</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* KPI CARD 5: Time to Approve Document (Accurate Rule 7) */}
        <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 relative overflow-hidden flex flex-col justify-between hover:border-amber-500/40 transition-all group">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5 font-mono">
                <Clock className="w-4 h-4" />
                <span>5. Time to Approve Document</span>
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                docApprovalKPI.avgTimeToApproveBusinessHours <= 18 ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
              }`}>
                {docApprovalKPI.slaAchievementRate}% On-SLA
              </span>
            </div>

            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-mono font-bold text-white tracking-tight">
                  {(docApprovalKPI.avgTimeToApproveBusinessHours / 9).toFixed(1)} Days
                </span>
                <span className="text-xs text-slate-400 font-mono">({docApprovalKPI.avgTimeToApproveBusinessHours}h Business)</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Strict formula: approved_at - submitted_at (excludes drafting time & weekends)
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-[11px]">
              <div>
                <span className="text-slate-500 block">Median</span>
                <span className="font-mono font-bold text-slate-200">{(docApprovalKPI.medianTimeToApproveBusinessHours / 9).toFixed(1)}d</span>
              </div>
              <div>
                <span className="text-slate-500 block">Fastest</span>
                <span className="font-mono font-bold text-emerald-400">{docApprovalKPI.fastestApprovalHours}h</span>
              </div>
              <div>
                <span className="text-slate-500 block">Longest</span>
                <span className="font-mono font-bold text-rose-400">{docApprovalKPI.longestApprovalHours}h</span>
              </div>
            </div>
          </div>

          <div className="pt-4 mt-3 border-t border-slate-800/80 flex items-center justify-between">
            <span className="text-[10px] text-slate-500 font-mono">{docApprovalKPI.approvedDocuments} Documents Approved</span>
            <button
              onClick={() => handleInspectCalculation('time_to_approve_document')}
              className="text-[11px] font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 transition-colors"
            >
              <span>View Calculation</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* KPI CARD 6: Requirement Documents Lifecycle & Approvals */}
        <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 relative overflow-hidden flex flex-col justify-between hover:border-indigo-500/40 transition-all group">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5 font-mono">
                <FileText className="w-4 h-4" />
                <span>6. Requirement Document Lifecycle</span>
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold border bg-indigo-500/15 text-indigo-400 border-indigo-500/30">
                {filteredDocs.length} Total Versions
              </span>
            </div>

            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-mono font-bold text-white tracking-tight">{docApprovalKPI.approvedDocuments}</span>
                <span className="text-xs text-slate-400 font-mono">Approved Specifications</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {docApprovalKPI.underReviewCount} Under Review • {docApprovalKPI.revisionRequiredCount} Revision Req • {docApprovalKPI.rejectedDocuments} Rejected
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-[11px]">
              <div>
                <span className="text-slate-500 block">BRD</span>
                <span className="font-mono font-bold text-slate-200">{filteredDocs.filter(d => d.documentType === 'BRD').length}</span>
              </div>
              <div>
                <span className="text-slate-500 block">FSD</span>
                <span className="font-mono font-bold text-slate-200">{filteredDocs.filter(d => d.documentType === 'FSD').length}</span>
              </div>
              <div>
                <span className="text-slate-500 block">TSD</span>
                <span className="font-mono font-bold text-slate-200">{filteredDocs.filter(d => d.documentType === 'TSD').length}</span>
              </div>
            </div>
          </div>

          <div className="pt-4 mt-3 border-t border-slate-800/80 flex items-center justify-between">
            <span className="text-[10px] text-slate-500 font-mono">{docApprovalKPI.pendingApprovalsCount} Approver Tasks Pending</span>
            <button
              onClick={() => handleInspectCalculation('time_to_approve_document')}
              className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors"
            >
              <span>View Calculation</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>

      {/* EXPLAINABLE AI OPERATIONAL INSIGHTS & RISK ENGINE (RULE 17) */}
      <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                <span>AI Operational Intelligence & Risk Diagnostics</span>
                <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 text-[10px] font-mono border border-slate-700">
                  Strictly Non-Source-of-Truth
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                AI reads raw operational events & KPI models to interpret delay risks, bottlenecks, and workload balances.
              </p>
            </div>
          </div>
          <span className="text-xs font-mono font-bold text-slate-400">
            {aiInsights.length} Active Insights
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {aiInsights.map(insight => {
            const severityBorder = 
              insight.severity === 'CRITICAL' ? 'border-rose-500/30 bg-rose-500/5' :
              insight.severity === 'WARNING' ? 'border-amber-500/30 bg-amber-500/5' : 'border-cyan-500/30 bg-cyan-500/5';
            
            const badgeColor = 
              insight.severity === 'CRITICAL' ? 'bg-rose-500/20 text-rose-400 border-rose-500/30' :
              insight.severity === 'WARNING' ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' : 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30';

            return (
              <div key={insight.id} className={`p-4 rounded-2xl border ${severityBorder} space-y-2.5 transition-all hover:scale-[1.01]`}>
                <div className="flex items-center justify-between">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border font-mono ${badgeColor}`}>
                    {insight.type.replace('_', ' ')} • {insight.severity}
                  </span>
                  <span className="text-[11px] text-slate-400 font-semibold">{insight.impactedEntity}</span>
                </div>

                <h3 className="font-bold text-white text-xs tracking-tight">{insight.title}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{insight.description}</p>

                {/* Evidence list from raw data */}
                <div className="space-y-1 pt-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">Raw Evidence:</span>
                  <ul className="space-y-0.5 text-[11px] text-slate-400">
                    {insight.evidence.map((ev, i) => (
                      <li key={i} className="flex items-center gap-1.5">
                        <span className="w-1 h-1 rounded-full bg-slate-500"></span>
                        <span>{ev}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Suggested Action */}
                <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-[11px] text-amber-300 flex items-start gap-2">
                  <ChevronRight className="w-3.5 h-3.5 text-amber-400 mt-0.5 flex-shrink-0" />
                  <span><strong>Suggested Action:</strong> {insight.recommendation}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* APPROVAL BOTTLENECK & VELOCITY DRILLDOWN TABLE */}
      {docApprovalKPI.bottlenecks.length > 0 && (
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                <span>Approver Response Time & Bottleneck Tracker</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Measures individual approver sign-off turnaround time in business hours.
              </p>
            </div>
          </div>

          <div className="border border-slate-800 rounded-2xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-850 text-slate-400 font-semibold border-b border-slate-800">
                <tr>
                  <th className="p-3">Approver Name</th>
                  <th className="p-3">Average Turnaround (Business Hours)</th>
                  <th className="p-3">Equivalent Work Days</th>
                  <th className="p-3">Pending Documents in Queue</th>
                  <th className="p-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-mono">
                {docApprovalKPI.bottlenecks.map(b => (
                  <tr key={b.approverName} className="hover:bg-slate-800/40 transition-colors">
                    <td className="p-3 font-sans font-semibold text-white">{b.approverName}</td>
                    <td className="p-3 text-amber-300 font-bold">{b.avgResponseHours} hrs</td>
                    <td className="p-3 text-slate-300">{(b.avgResponseHours / 9).toFixed(1)} days</td>
                    <td className="p-3 text-slate-300 font-bold">{b.pendingCount} pending</td>
                    <td className="p-3 text-right">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        b.avgResponseHours <= 18 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                        b.avgResponseHours <= 27 ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                        'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      }`}>
                        {b.avgResponseHours <= 18 ? 'ON TRACK' : b.avgResponseHours <= 27 ? 'WARNING' : 'BOTTLENECK'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* AUDITABILITY MODAL ("VIEW CALCULATION") */}
      <KPICalculationDetailModal
        auditData={activeAuditMetric}
        isOpen={!!activeAuditMetric}
        onClose={() => setActiveAuditMetric(null)}
      />

      {/* RAW DATA EXPORT MODAL */}
      <RawDataExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
      />

    </div>
  );
};
