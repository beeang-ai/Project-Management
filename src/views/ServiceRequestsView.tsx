import React, { useState } from 'react';
import { 
  Headphones, Plus, Search, Filter, Clock, CheckCircle2, 
  AlertCircle, AlertTriangle, ArrowRight, UserCheck, ShieldAlert, Check
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ServiceRequest, ServiceRequestStatus, ServiceRequestPriority } from '../types';
import { NewServiceRequestModal } from '../components/modals/NewServiceRequestModal';

export const ServiceRequestsView: React.FC = () => {
  const { serviceRequests, users, projects, currentUser, updateServiceRequestStatus } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [isNewSRModalOpen, setIsNewSRModalOpen] = useState(false);
  const [selectedSRForResolution, setSelectedSRForResolution] = useState<ServiceRequest | null>(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [rootCause, setRootCause] = useState('');

  const filteredSRs = serviceRequests.filter(sr => {
    if (statusFilter !== 'all' && sr.status !== statusFilter) return false;
    if (priorityFilter !== 'all' && sr.priority !== priorityFilter) return false;
    if (assigneeFilter !== 'all') {
      const rawIds = sr.assigneeIds && sr.assigneeIds.length > 0 ? sr.assigneeIds : (sr.assignedTo ? [sr.assignedTo] : []);
      if (!rawIds.includes(assigneeFilter)) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        sr.requestNumber.toLowerCase().includes(q) ||
        sr.title.toLowerCase().includes(q) ||
        sr.requester.toLowerCase().includes(q) ||
        sr.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleStatusTransition = async (sr: ServiceRequest, nextStatus: ServiceRequestStatus) => {
    if (nextStatus === 'RESOLVED') {
      setSelectedSRForResolution(sr);
    } else {
      await updateServiceRequestStatus(sr.id, nextStatus);
    }
  };

  const handleConfirmResolution = async () => {
    if (!selectedSRForResolution) return;
    await updateServiceRequestStatus(
      selectedSRForResolution.id,
      'RESOLVED',
      resolutionNote.trim() || 'Issue resolved per verification.',
      rootCause.trim() || 'Operational root cause documented.'
    );
    setSelectedSRForResolution(null);
    setResolutionNote('');
    setRootCause('');
  };

  // Status badge colors
  const getStatusBadge = (status: ServiceRequestStatus) => {
    switch (status) {
      case 'NEW': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'ASSIGNED': return 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30';
      case 'IN_PROGRESS': return 'bg-amber-500/20 text-amber-400 border-amber-500/30 animate-pulse';
      case 'WAITING_USER':
      case 'WAITING_VENDOR': return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
      case 'RESOLVED': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      case 'CLOSED': return 'bg-slate-700/50 text-slate-400 border-slate-700';
      case 'CANCELLED': return 'bg-rose-500/20 text-rose-400 border-rose-500/30';
    }
  };

  const getPriorityBadge = (priority: ServiceRequestPriority) => {
    switch (priority) {
      case 'CRITICAL': return 'bg-rose-500/20 text-rose-400 border-rose-500/40';
      case 'HIGH': return 'bg-orange-500/20 text-orange-400 border-orange-500/40';
      case 'MEDIUM': return 'bg-amber-500/20 text-amber-400 border-amber-500/40';
      case 'LOW': return 'bg-slate-800 text-slate-400 border-slate-700';
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
            <Headphones className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Service Requests & ITSM</h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Operational ticket handling with immutable lifecycle timestamps and SLA compliance tracking.
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsNewSRModalOpen(true)}
          className="px-4 py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition-all shadow-md shadow-cyan-500/20 self-start sm:self-center"
        >
          <Plus className="w-4 h-4" />
          <span>New Service Request</span>
        </button>
      </div>

      {/* Summary KPI Badges */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Total Tickets</span>
          <span className="text-xl font-mono font-bold text-white mt-0.5 block">{serviceRequests.length}</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-900 border border-blue-500/20">
          <span className="text-[10px] font-semibold text-blue-400 uppercase tracking-wider block">New / Queue</span>
          <span className="text-xl font-mono font-bold text-blue-300 mt-0.5 block">
            {serviceRequests.filter(s => s.status === 'NEW').length}
          </span>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-900 border border-amber-500/20">
          <span className="text-[10px] font-semibold text-amber-400 uppercase tracking-wider block">In Progress</span>
          <span className="text-xl font-mono font-bold text-amber-300 mt-0.5 block">
            {serviceRequests.filter(s => s.status === 'IN_PROGRESS' || s.status === 'ASSIGNED').length}
          </span>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-900 border border-emerald-500/20">
          <span className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider block">Resolved</span>
          <span className="text-xl font-mono font-bold text-emerald-300 mt-0.5 block">
            {serviceRequests.filter(s => s.status === 'RESOLVED').length}
          </span>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Closed</span>
          <span className="text-xl font-mono font-bold text-slate-300 mt-0.5 block">
            {serviceRequests.filter(s => s.status === 'CLOSED').length}
          </span>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-900 border border-rose-500/20">
          <span className="text-[10px] font-semibold text-rose-400 uppercase tracking-wider block">SLA Breaches</span>
          <span className="text-xl font-mono font-bold text-rose-300 mt-0.5 block">
            {serviceRequests.filter(s => s.slaStatus === 'BREACHED').length}
          </span>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by ticket #, title, requester, or category..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-850 border border-slate-750 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-850 border border-slate-750 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
          >
            <option value="all">All Statuses</option>
            <option value="NEW">NEW</option>
            <option value="ASSIGNED">ASSIGNED</option>
            <option value="IN_PROGRESS">IN PROGRESS</option>
            <option value="RESOLVED">RESOLVED</option>
            <option value="CLOSED">CLOSED</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-850 border border-slate-750 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
          >
            <option value="all">All Priorities</option>
            <option value="CRITICAL">CRITICAL</option>
            <option value="HIGH">HIGH</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="LOW">LOW</option>
          </select>

          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-850 border border-slate-750 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
          >
            <option value="all">All Assignees</option>
            {users.map(u => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Service Request Table */}
      <div className="border border-slate-800 rounded-3xl overflow-hidden bg-slate-900/60 shadow-xl">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-850 text-slate-400 font-semibold border-b border-slate-800">
            <tr>
              <th className="p-3.5">Ticket # & Title</th>
              <th className="p-3.5">Requester & Dept</th>
              <th className="p-3.5">Category</th>
              <th className="p-3.5">Priority</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">SLA Target</th>
              <th className="p-3.5">Assignees</th>
              <th className="p-3.5 text-right">Lifecycle Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {filteredSRs.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-slate-500">
                  No service requests matching the filter criteria.
                </td>
              </tr>
            ) : (
              filteredSRs.map(sr => {
                const rawIds = sr.assigneeIds && sr.assigneeIds.length > 0 
                  ? sr.assigneeIds 
                  : (sr.assignedTo ? [sr.assignedTo] : []);
                const assignedMembers = rawIds
                  .map(uid => users.find(u => u.id === uid))
                  .filter(Boolean) as typeof users;

                return (
                  <tr key={sr.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="p-3.5">
                      <div className="font-mono font-bold text-cyan-400 text-[11px]">{sr.requestNumber}</div>
                      <div className="font-semibold text-white mt-0.5 max-w-sm">{sr.title}</div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                        Created: {new Date(sr.createdAt).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>

                    <td className="p-3.5">
                      <div className="font-semibold text-slate-200">{sr.requester}</div>
                      <div className="text-[10px] text-slate-400">{sr.department}</div>
                    </td>

                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-slate-300 text-[11px] border border-slate-750">
                        {sr.category}
                      </span>
                    </td>

                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getPriorityBadge(sr.priority)}`}>
                        {sr.priority}
                      </span>
                    </td>

                    <td className="p-3.5">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadge(sr.status)}`}>
                        {sr.status}
                      </span>
                    </td>

                    <td className="p-3.5">
                      <div className="font-mono font-bold text-slate-200">{sr.slaTargetHours}h</div>
                      <div className={`text-[10px] font-bold ${
                        sr.slaStatus === 'ACHIEVED' ? 'text-emerald-400' :
                        sr.slaStatus === 'BREACHED' ? 'text-rose-400' : 'text-amber-400'
                      }`}>
                        {sr.slaStatus}
                      </div>
                    </td>

                    <td className="p-3.5">
                      {assignedMembers.length > 0 ? (
                        <div className="flex items-center gap-1.5">
                          <div className="flex -space-x-1.5 overflow-hidden">
                            {assignedMembers.map(m => (
                              <img
                                key={m.id}
                                src={m.avatar}
                                alt={m.name}
                                title={`${m.name} (${m.jobTitle || 'Member'})`}
                                className="inline-block w-5 h-5 rounded-full ring-1.5 ring-slate-900 object-cover"
                              />
                            ))}
                          </div>
                          <span className="text-slate-200 truncate max-w-[120px]">
                            {assignedMembers.length === 1
                              ? assignedMembers[0].name
                              : `${assignedMembers[0].name} +${assignedMembers.length - 1}`}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-500 italic">Unassigned</span>
                      )}
                    </td>

                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {sr.status === 'NEW' && (
                          <button
                            onClick={() => handleStatusTransition(sr, 'IN_PROGRESS')}
                            className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 text-[10px] font-bold transition-all"
                          >
                            Start Work
                          </button>
                        )}

                        {sr.status === 'IN_PROGRESS' && (
                          <button
                            onClick={() => handleStatusTransition(sr, 'RESOLVED')}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold transition-all"
                          >
                            Resolve Ticket
                          </button>
                        )}

                        {sr.status === 'RESOLVED' && (
                          <button
                            onClick={() => handleStatusTransition(sr, 'CLOSED')}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 border border-slate-700 text-[10px] font-bold transition-all"
                          >
                            Close Ticket
                          </button>
                        )}

                        {sr.status === 'CLOSED' && (
                          <span className="text-[10px] text-slate-500 font-mono">Closed ✓</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Resolution Note Modal */}
      {selectedSRForResolution && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="bg-slate-900 border border-slate-750 rounded-3xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white">Resolve Service Request: {selectedSRForResolution.requestNumber}</h3>
            
            <div>
              <label className="block text-slate-300 font-semibold mb-1 text-xs">Resolution Summary *</label>
              <textarea
                rows={3}
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                placeholder="Explain the technical resolution, configuration applied, or patch deployed..."
                className="w-full px-3 py-2 rounded-xl bg-slate-850 border border-slate-750 text-white text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1 text-xs">Root Cause Analysis (RCA)</label>
              <input
                type="text"
                value={rootCause}
                onChange={(e) => setRootCause(e.target.value)}
                placeholder="e.g. Table mapping discrepancy, network timeout..."
                className="w-full px-3 py-2 rounded-xl bg-slate-850 border border-slate-750 text-white text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setSelectedSRForResolution(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmResolution}
                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md shadow-emerald-500/20"
              >
                Confirm Resolution
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New SR Modal */}
      <NewServiceRequestModal
        isOpen={isNewSRModalOpen}
        onClose={() => setIsNewSRModalOpen(false)}
      />

    </div>
  );
};
