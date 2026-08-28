import { 
  Project, 
  Task, 
  Milestone, 
  Deliverable, 
  ChangeRequest, 
  RequirementDocument, 
  DocumentApprovalHistory, 
  ServiceRequest, 
  User,
  AIOperationalInsight 
} from '../types';
import { 
  calculateProjectAccomplishment, 
  calculateDocumentApprovalKPI, 
  calculateServiceRequestKPI,
  calculateChangeRequestKPI 
} from './kpiCalculationEngine';

export function generateAIOperationalInsights(
  projects: Project[],
  tasks: Task[],
  milestones: Milestone[],
  deliverables: Deliverable[],
  changeRequests: ChangeRequest[],
  requirements: RequirementDocument[],
  approvalHistories: DocumentApprovalHistory[],
  serviceRequests: ServiceRequest[],
  users: User[]
): AIOperationalInsight[] {
  const insights: AIOperationalInsight[] = [];
  const todayStr = new Date().toISOString().split('T')[0];

  // 1. PROJECT DELAY RISK DETECTION
  projects.forEach(project => {
    const pTasks = tasks.filter(t => t.projectId === project.id);
    const overdueTasks = pTasks.filter(t => t.status !== 'DONE' && t.status !== 'CANCELLED' && t.dueDate < todayStr);
    const delayedMilestones = milestones.filter(m => m.projectId === project.id && (m.status === 'DELAYED' || (m.status !== 'COMPLETED' && m.targetDate < todayStr)));
    const openCRs = changeRequests.filter(c => c.projectId === project.id && !['CLOSED', 'IMPLEMENTED', 'REJECTED'].includes(c.status));

    const totalCrTimelineDays = openCRs.reduce((sum, c) => sum + (c.timelineImpactDays || 0), 0);

    if (overdueTasks.length >= 2 || delayedMilestones.length >= 1 || totalCrTimelineDays >= 7) {
      insights.push({
        id: `insight-proj-${project.id}`,
        type: 'DELAY_RISK',
        severity: overdueTasks.length >= 3 || delayedMilestones.length >= 2 ? 'CRITICAL' : 'WARNING',
        title: `Project Schedule Risk: ${project.name}`,
        description: `Project has high risk of delivery slippage due to ${overdueTasks.length} overdue tasks, ${delayedMilestones.length} delayed milestones, and pending CRs adding +${totalCrTimelineDays} days.`,
        impactedEntity: `${project.code}: ${project.name}`,
        evidence: [
          `${overdueTasks.length} uncompleted tasks past due date.`,
          `${delayedMilestones.length} key milestones behind target schedule.`,
          `Cumulative +${totalCrTimelineDays} days timeline impact from ${openCRs.length} active Change Requests.`
        ],
        recommendation: `Conduct an immediate scope and resource triage meeting. Consider fast-tracking blockers or issuing a formal baseline re-schedule via approved CR.`
      });
    }
  });

  // 2. DOCUMENT APPROVAL BOTTLENECKS
  const approvalKPI = calculateDocumentApprovalKPI(requirements, approvalHistories);
  const criticalBottlenecks = approvalKPI.bottlenecks.filter(b => b.avgResponseHours > 24 || b.pendingCount >= 2);

  criticalBottlenecks.forEach((b, idx) => {
    insights.push({
      id: `insight-appr-${idx}`,
      type: 'APPROVAL_BOTTLENECK',
      severity: b.avgResponseHours > 36 || b.pendingCount >= 3 ? 'CRITICAL' : 'WARNING',
      title: `Document Sign-off Bottleneck: ${b.approverName}`,
      description: `Approver has ${b.pendingCount} pending documents with an average review cycle of ${b.avgResponseHours} business hours (Target: 18h / 2 business days).`,
      impactedEntity: `Approver: ${b.approverName}`,
      evidence: [
        `Average sign-off velocity: ${b.avgResponseHours} business hours.`,
        `${b.pendingCount} requirement documents currently waiting in review queue.`
      ],
      recommendation: `Send an automated high-priority reminder or configure temporary delegate authority to prevent project delivery blockage.`
    });
  });

  // 3. SERVICE REQUEST RECURRING ISSUES & SLA RISK
  const srKPI = calculateServiceRequestKPI(serviceRequests);
  const categoryCounts: Record<string, number> = {};
  serviceRequests.forEach(sr => {
    categoryCounts[sr.category] = (categoryCounts[sr.category] || 0) + 1;
  });

  Object.entries(categoryCounts).forEach(([cat, count]) => {
    if (count >= 3) {
      insights.push({
        id: `insight-sr-${cat}`,
        type: 'RECURRING_SR',
        severity: count >= 5 ? 'WARNING' : 'INFO',
        title: `Recurring Service Request Cluster: ${cat}`,
        description: `High volume of ${count} service requests registered under category '${cat}'. Indicates systemic operational friction or training gap.`,
        impactedEntity: `Category: ${cat}`,
        evidence: [
          `${count} total tickets reported in this category.`,
          `SLA achievement rate in this domain: ${srKPI.slaAchievementRate}%.`
        ],
        recommendation: `Initiate a root cause analysis (RCA) or build automated self-service documentation / batch automation to permanently eliminate repeat tickets.`
      });
    }
  });

  // 4. TEAM MEMBER WORKLOAD IMBALANCES
  users.filter(u => u.role === 'member' || u.role === 'project_manager').forEach(user => {
    const userTasks = tasks.filter(t => t.assigneeId === user.id && t.status !== 'DONE' && t.status !== 'CANCELLED');
    const userOverdue = userTasks.filter(t => t.dueDate < todayStr);

    if (userTasks.length >= 6 || userOverdue.length >= 3) {
      insights.push({
        id: `insight-workload-${user.id}`,
        type: 'WORKLOAD_IMBALANCE',
        severity: userOverdue.length >= 3 ? 'CRITICAL' : 'WARNING',
        title: `Workload Saturation Alert: ${user.name}`,
        description: `Member is assigned ${userTasks.length} active tasks with ${userOverdue.length} already overdue. High burnout and deadline breach probability.`,
        impactedEntity: `Member: ${user.name} (${user.jobTitle})`,
        evidence: [
          `${userTasks.length} active open tasks in queue.`,
          `${userOverdue.length} overdue tasks requiring immediate attention.`
        ],
        recommendation: `Re-allocate ${Math.ceil(userTasks.length / 3)} low-priority backlog tasks to other team members with lighter capacity.`
      });
    }
  });

  return insights;
}
