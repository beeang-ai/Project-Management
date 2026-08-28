import React from 'react';
import { 
  Home, FolderKanban, CheckSquare, Calendar, BarChart3, 
  Settings, ShieldCheck, Database, Headphones, Sparkles, Activity
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export type ActiveTab = 'my-day' | 'kpi' | 'service-requests' | 'projects' | 'tasks' | 'meetings' | 'calendar' | 'reports' | 'settings';

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  selectedProjectId: string | null;
  setSelectedProjectId: (id: string | null) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  selectedProjectId,
  setSelectedProjectId,
}) => {
  const { tasks, currentUser, projects, serviceRequests, connectionStatus } = useApp();

  const myTasks = tasks.filter(t => t.assigneeId === currentUser.id && t.status !== 'DONE' && t.status !== 'CANCELLED');
  const overdueCount = myTasks.filter(t => t.riskScore?.level === 'CRITICAL' || (t.dueDate < '2026-08-26' && t.status !== 'DONE')).length;
  const criticalProjects = projects.filter(p => p.health === 'CRITICAL').length;
  const openSRs = serviceRequests.filter(s => s.status !== 'CLOSED' && s.status !== 'RESOLVED').length;

  const navItems: { id: ActiveTab; label: string; icon: React.FC<{ className?: string }>; badge?: number; badgeColor?: string }[] = [
    {
      id: 'my-day',
      label: 'My Day',
      icon: Home,
      badge: myTasks.length,
      badgeColor: overdueCount > 0 ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40' : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
    },
    {
      id: 'kpi',
      label: 'KPI Command Center',
      icon: Activity,
    },
    {
      id: 'service-requests',
      label: 'Service Requests',
      icon: Headphones,
      badge: openSRs > 0 ? openSRs : undefined,
      badgeColor: 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40'
    },
    {
      id: 'projects',
      label: 'Projects',
      icon: FolderKanban,
      badge: criticalProjects > 0 ? criticalProjects : undefined,
      badgeColor: 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
    },
    {
      id: 'tasks',
      label: 'Tasks',
      icon: CheckSquare,
      badge: tasks.filter(t => t.status !== 'DONE' && t.status !== 'CANCELLED').length,
      badgeColor: 'bg-slate-800 text-slate-400 border border-slate-700'
    },
    {
      id: 'meetings',
      label: 'Meetings',
      icon: Calendar,
    },
    {
      id: 'calendar',
      label: 'Calendar',
      icon: Calendar,
    },
    {
      id: 'reports',
      label: 'Executive Reports',
      icon: BarChart3,
    },
    {
      id: 'settings',
      label: 'System Config',
      icon: Settings,
      badge: connectionStatus === 'CONNECTED' ? undefined : undefined,
    }
  ];

  return (
    <aside className="w-64 flex-shrink-0 bg-slate-900/60 backdrop-blur-md border-r border-slate-800/80 flex flex-col justify-between p-4 min-h-[calc(100vh-61px)]">
      <div className="space-y-6">
        {/* Navigation Group */}
        <div>
          <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase px-3 mb-2 font-mono">
            Navigation
          </div>
          <nav className="space-y-1">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    if (item.id !== 'projects') setSelectedProjectId(null);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-sm shadow-amber-500/10'
                      : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${item.badgeColor}`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Quick Project Filter */}
        <div>
          <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase px-3 mb-2 font-mono flex items-center justify-between">
            <span>Active Projects</span>
            <span className="text-[10px] font-normal text-slate-400">({projects.length})</span>
          </div>
          <div className="space-y-1">
            {projects.map(p => {
              const isSelected = selectedProjectId === p.id && activeTab === 'projects';
              const healthIndicator = 
                p.health === 'HEALTHY' ? 'bg-emerald-400' :
                p.health === 'ATTENTION' ? 'bg-amber-400' : 'bg-rose-500 animate-pulse';

              return (
                <button
                  key={p.id}
                  onClick={() => {
                    setSelectedProjectId(p.id);
                    setActiveTab('projects');
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left text-xs transition-colors ${
                    isSelected 
                      ? 'bg-slate-800 text-amber-300 font-medium border border-slate-700' 
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${healthIndicator}`}></span>
                    <span className="truncate">{p.name}</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 ml-1 flex-shrink-0">{p.code}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Backend & Escalation Live Indicator */}
      <div className="space-y-2">
        <div className="p-3 rounded-xl bg-slate-850/80 border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-300 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-emerald-400" />
              <span>Backend</span>
            </span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold ${
              connectionStatus === 'CONNECTED' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-400'
            }`}>
              {connectionStatus === 'CONNECTED' ? 'SUPABASE' : 'LOCAL SYNC'}
            </span>
          </div>
          <p className="text-[10px] text-slate-400 leading-tight">
            {connectionStatus === 'CONNECTED' ? 'PostgreSQL Cloud Synchronized' : 'Ready for Supabase connection'}
          </p>
        </div>
      </div>
    </aside>
  );
};
