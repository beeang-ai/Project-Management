import React from 'react';
import { 
  X, User, Mail, Building, Briefcase, Hash, Globe, 
  FolderKanban, CheckSquare, Calendar, GitPullRequest, 
  PackageCheck, FileText, Activity, ShieldCheck, Clock 
} from 'lucide-react';
import { User as UserType } from '../../types';
import { useApp } from '../../context/AppContext';
import { memberService } from '../../services/memberService';

interface UserDetailModalProps {
  user: UserType | null;
  isOpen: boolean;
  onClose: () => void;
}

export const UserDetailModal: React.FC<UserDetailModalProps> = ({
  user,
  isOpen,
  onClose
}) => {
  const { 
    projects, tasks, meetings, changeRequests, deliverables, requirementDocuments 
  } = useApp();

  if (!isOpen || !user) return null;

  const metrics = memberService.computeUserDetailMetrics(
    user,
    projects,
    tasks,
    meetings,
    changeRequests,
    deliverables,
    requirementDocuments
  );

  const userProjects = projects.filter(p => 
    p.managerId === user.id || (p.members || []).some(m => m.userId === user.id)
  );

  const userTasks = tasks.filter(t => t.assigneeId === user.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative space-y-6 max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* User Profile Card */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="flex items-center gap-4">
            <img
              src={user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
              alt={user.name}
              className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-500/40 shadow-lg"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150';
              }}
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold text-white tracking-tight">{user.name}</h2>
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase border ${
                  user.role === 'admin' ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' :
                  user.role === 'project_manager' ? 'bg-sky-500/20 text-sky-400 border-sky-500/30' :
                  'bg-slate-800 text-slate-300 border-slate-700'
                }`}>
                  {user.role.replace('_', ' ')}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  user.status === 'ACTIVE' || !user.status ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' :
                  user.status === 'INACTIVE' ? 'bg-slate-800 text-slate-400 border-slate-700' :
                  'bg-rose-500/20 text-rose-400 border-rose-500/30'
                }`}>
                  {user.status || 'ACTIVE'}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">{user.email}</p>
              <p className="text-xs text-slate-300 font-medium mt-1">
                {user.jobTitle || user.position || 'Team Member'} • {user.department || 'Digital Transformation'}
              </p>
            </div>
          </div>
        </div>

        {/* 6 Transactional Pillars for User */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-2xl bg-slate-850/70 border border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Assigned Projects</span>
              <FolderKanban className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-mono font-bold text-white mt-1.5">{metrics.assignedProjectCount}</div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-850/70 border border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Active / Total Tasks</span>
              <CheckSquare className="w-4 h-4 text-sky-400" />
            </div>
            <div className="text-2xl font-mono font-bold text-white mt-1.5">
              {metrics.completedTaskCount}/{metrics.assignedTaskCount}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-850/70 border border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Meetings Involving</span>
              <Calendar className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-mono font-bold text-white mt-1.5">{metrics.participatedMeetingCount + metrics.organizedMeetingCount}</div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-850/70 border border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Change Requests</span>
              <GitPullRequest className="w-4 h-4 text-violet-400" />
            </div>
            <div className="text-2xl font-mono font-bold text-white mt-1.5">{metrics.submittedCRCount}</div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-850/70 border border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Deliverables</span>
              <PackageCheck className="w-4 h-4 text-teal-400" />
            </div>
            <div className="text-2xl font-mono font-bold text-white mt-1.5">{metrics.ownedDeliverableCount}</div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-850/70 border border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Specs / Requirements</span>
              <FileText className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-mono font-bold text-white mt-1.5">{metrics.ownedDocCount}</div>
          </div>
        </div>

        {/* Assigned Projects List */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
            Participating Projects ({userProjects.length})
          </h3>
          {userProjects.length === 0 ? (
            <p className="text-xs text-slate-500 italic p-3 rounded-xl bg-slate-950/40 border border-slate-850">
              User belum terdaftar pada project manapun.
            </p>
          ) : (
            <div className="space-y-2">
              {userProjects.map(p => (
                <div key={p.id} className="p-3 rounded-xl bg-slate-850/60 border border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="font-mono text-amber-400 text-xs font-semibold block">{p.code}</span>
                    <span className="text-xs font-bold text-white">{p.name}</span>
                  </div>
                  <span className="text-xs font-mono text-slate-400">{p.category}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Tasks List */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
            Recent Assigned Tasks ({userTasks.length})
          </h3>
          {userTasks.length === 0 ? (
            <p className="text-xs text-slate-500 italic p-3 rounded-xl bg-slate-950/40 border border-slate-850">
              Belum ada task yang ditugaskan ke user ini.
            </p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {userTasks.slice(0, 5).map(t => (
                <div key={t.id} className="p-3 rounded-xl bg-slate-850/60 border border-slate-800 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-mono text-amber-400 font-bold block">{t.taskCode}</span>
                    <span className="font-semibold text-slate-200">{t.title}</span>
                  </div>
                  <div className="text-right">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      t.status === 'DONE' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-300'
                    }`}>
                      {t.status}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">Due: {t.dueDate || '-'}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
