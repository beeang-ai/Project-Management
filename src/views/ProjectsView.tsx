import React, { useState } from 'react';
import { 
  FolderKanban, Plus, ShieldAlert, CheckCircle2, Clock, AlertTriangle, 
  ChevronRight, Users, Calendar, ArrowRight, DollarSign, Layers, Flame
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Project, Task, HealthStatus } from '../types';
import { evaluateProjectHealth } from '../services/projectHealthEngine';

interface ProjectsViewProps {
  onSelectProject: (projectId: string) => void;
  onOpenNewProject: () => void;
  onOpenTaskDetail: (task: Task) => void;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  onSelectProject,
  onOpenNewProject,
  onOpenTaskDetail
}) => {
  const { projects, tasks, users, categories: masterCategories } = useApp();
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [filterHealth, setFilterHealth] = useState<string>('ALL');

  const categoryOptions = ['ALL', ...masterCategories.map(c => c.name)];

  const filteredProjects = projects.filter(p => {
    if (filterCategory !== 'ALL' && p.category !== filterCategory) return false;
    if (filterHealth !== 'ALL' && p.health !== filterHealth) return false;
    return true;
  });

  const getHealthBadge = (health: HealthStatus) => {
    switch (health) {
      case 'HEALTHY':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>HEALTHY</span>
          </span>
        );
      case 'ATTENTION':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
            <span className="w-2 h-2 rounded-full bg-amber-400"></span>
            <span>ATTENTION</span>
          </span>
        );
      case 'CRITICAL':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30 animate-pulse">
            <span className="w-2 h-2 rounded-full bg-rose-500"></span>
            <span>CRITICAL</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <FolderKanban className="w-6 h-6 text-amber-400" />
            <span>Project Command Portfolio</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Monitoring kesehatan proyek secara otomatis berdasarkan status milestone, overdue ratio, dan dependency blocker.
          </p>
        </div>

        <button
          onClick={onOpenNewProject}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20 transition-all self-start sm:self-center"
        >
          <Plus className="w-4 h-4" />
          <span>New Project</span>
        </button>
      </div>

      {/* Portfolio Health Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl glass-panel border border-slate-800">
          <span className="text-xs font-semibold text-slate-400 block">Total Projects</span>
          <div className="text-2xl font-mono font-bold text-white mt-1">{projects.length}</div>
          <span className="text-[11px] text-slate-400">Active portfolio items</span>
        </div>

        <div className="p-4 rounded-xl glass-panel border border-emerald-500/20">
          <span className="text-xs font-semibold text-emerald-400 block flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>Healthy Projects</span>
          </span>
          <div className="text-2xl font-mono font-bold text-white mt-1">
            {projects.filter(p => p.health === 'HEALTHY').length}
          </div>
          <span className="text-[11px] text-emerald-300/80">Schedule & Budget on track</span>
        </div>

        <div className="p-4 rounded-xl glass-panel border border-amber-500/20">
          <span className="text-xs font-semibold text-amber-400 block flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-400"></span>
            <span>Attention Required</span>
          </span>
          <div className="text-2xl font-mono font-bold text-white mt-1">
            {projects.filter(p => p.health === 'ATTENTION').length}
          </div>
          <span className="text-[11px] text-amber-300/80">Minor delay / Blocked item</span>
        </div>

        <div className="p-4 rounded-xl glass-panel border border-rose-500/20">
          <span className="text-xs font-semibold text-rose-400 block flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-500"></span>
            <span>Critical Health</span>
          </span>
          <div className="text-2xl font-mono font-bold text-white mt-1">
            {projects.filter(p => p.health === 'CRITICAL').length}
          </div>
          <span className="text-[11px] text-rose-300/80">Overdue {'>'} 10% / Delay milestone</span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {categoryOptions.map(cat => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filterCategory === cat
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'bg-slate-850 text-slate-300 hover:bg-slate-800 border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-400 font-medium">Health Filter:</span>
          <select
            value={filterHealth}
            onChange={(e) => setFilterHealth(e.target.value)}
            className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none"
          >
            <option value="ALL">All Health</option>
            <option value="HEALTHY">🟢 Healthy</option>
            <option value="ATTENTION">🟡 Attention</option>
            <option value="CRITICAL">🔴 Critical</option>
          </select>
        </div>
      </div>

      {/* Project Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredProjects.map(project => {
          const healthAnalysis = evaluateProjectHealth(project, tasks);
          const manager = users.find(u => u.id === project.managerId);
          const projectTasks = tasks.filter(t => t.projectId === project.id);

          return (
            <div
              key={project.id}
              className="rounded-2xl glass-panel border border-slate-800 hover:border-slate-700 p-5 space-y-4 flex flex-col justify-between transition-all group"
            >
              <div className="space-y-3">
                {/* Card Top: Code, Category, Health Badge */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-amber-400 border border-slate-700">
                      {project.code}
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium">{project.category}</span>
                  </div>
                  {getHealthBadge(project.health)}
                </div>

                {/* Project Title & Description */}
                <div>
                  <h3 
                    onClick={() => onSelectProject(project.id)}
                    className="text-base font-bold text-white group-hover:text-amber-300 transition-colors cursor-pointer"
                  >
                    {project.name}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {project.description}
                  </p>
                </div>

                {/* Progress Bar & Task Numbers */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-medium">Overall Progress</span>
                    <span className="font-mono font-bold text-amber-400">{healthAnalysis.metrics.completionPercentage}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                    <div
                      className={`h-full rounded-full ${
                        project.health === 'CRITICAL' ? 'bg-rose-500' :
                        project.health === 'ATTENTION' ? 'bg-amber-500' : 'bg-emerald-400'
                      }`}
                      style={{ width: `${healthAnalysis.metrics.completionPercentage}%` }}
                    ></div>
                  </div>

                  {/* Task Stat Pills */}
                  <div className="grid grid-cols-4 gap-1.5 pt-2 text-center text-[10px] font-mono">
                    <div className="p-1.5 rounded bg-slate-850 border border-slate-800">
                      <span className="text-emerald-400 block font-bold">{healthAnalysis.metrics.completedTasks}</span>
                      <span className="text-slate-400">Done</span>
                    </div>
                    <div className="p-1.5 rounded bg-slate-850 border border-slate-800">
                      <span className="text-sky-400 block font-bold">{healthAnalysis.metrics.inProgressTasks}</span>
                      <span className="text-slate-400">In Prog</span>
                    </div>
                    <div className="p-1.5 rounded bg-slate-850 border border-slate-800">
                      <span className="text-amber-400 block font-bold">{healthAnalysis.metrics.toDoTasks}</span>
                      <span className="text-slate-400">To Do</span>
                    </div>
                    <div className="p-1.5 rounded bg-slate-850 border border-slate-800">
                      <span className="text-rose-400 block font-bold">{healthAnalysis.metrics.overdueTasks}</span>
                      <span className="text-slate-400">Overdue</span>
                    </div>
                  </div>
                </div>

                {/* Health Diagnostics Alert */}
                {project.healthReason && (
                  <div className={`p-2.5 rounded-xl text-xs flex items-start gap-2 ${
                    project.health === 'CRITICAL' ? 'bg-rose-500/10 text-rose-300 border border-rose-500/20' :
                    project.health === 'ATTENTION' ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20' :
                    'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                  }`}>
                    <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span className="leading-snug text-[11px]">{project.healthReason}</span>
                  </div>
                )}
              </div>

              {/* Card Footer: Members & Open Action */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-2 overflow-hidden">
                    {project.members.map(m => {
                      const u = users.find(x => x.id === m.userId);
                      return (
                        <img
                          key={m.userId}
                          src={u?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                          alt={u?.name || 'Member'}
                          title={`${u?.name} (${m.role})`}
                          className="w-6 h-6 rounded-full border-2 border-slate-900 object-cover"
                        />
                      );
                    })}
                  </div>
                  <span className="text-[11px] text-slate-400">{project.members.length} members</span>
                </div>

                <button
                  onClick={() => onSelectProject(project.id)}
                  className="flex items-center gap-1 text-xs font-bold text-amber-400 hover:text-amber-300 group-hover:translate-x-0.5 transition-all"
                >
                  <span>Project Dashboard</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
