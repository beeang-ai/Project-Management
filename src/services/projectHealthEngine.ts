import { Project, Task, HealthStatus } from '../types';
import { isPast, parseISO } from 'date-fns';

export interface ProjectHealthAnalysis {
  health: HealthStatus;
  reasons: string[];
  metrics: {
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    toDoTasks: number;
    overdueTasks: number;
    blockedTasks: number;
    waitingTasks: number;
    overduePercentage: number;
    completionPercentage: number;
  };
}

export function evaluateProjectHealth(project: Project, tasks: Task[]): ProjectHealthAnalysis {
  const projectTasks = tasks.filter(t => t.projectId === project.id);
  const totalTasks = projectTasks.length;

  if (totalTasks === 0) {
    return {
      health: 'HEALTHY',
      reasons: ['No tasks defined yet or project recently created.'],
      metrics: {
        totalTasks: 0,
        completedTasks: 0,
        inProgressTasks: 0,
        toDoTasks: 0,
        overdueTasks: 0,
        blockedTasks: 0,
        waitingTasks: 0,
        overduePercentage: 0,
        completionPercentage: 0,
      }
    };
  }

  const completedTasks = projectTasks.filter(t => t.status === 'DONE').length;
  const inProgressTasks = projectTasks.filter(t => t.status === 'IN_PROGRESS').length;
  const toDoTasks = projectTasks.filter(t => t.status === 'TO_DO' || t.status === 'BACKLOG').length;
  const blockedTasks = projectTasks.filter(t => t.status === 'BLOCKED').length;
  const waitingTasks = projectTasks.filter(t => t.status === 'WAITING').length;

  const overdueTasks = projectTasks.filter(t => {
    if (t.status === 'DONE' || t.status === 'CANCELLED') return false;
    try {
      const d = parseISO(t.dueDate);
      return isPast(d) && d.toDateString() !== new Date().toDateString();
    } catch {
      return false;
    }
  }).length;

  const overduePercentage = Math.round((overdueTasks / totalTasks) * 100);
  const completionPercentage = Math.round((completedTasks / totalTasks) * 100);

  const criticalTasksOverdue = projectTasks.filter(
    t => t.priority === 'CRITICAL' && t.status !== 'DONE' && isPast(parseISO(t.dueDate))
  );

  const delayedMilestones = (project.milestones || []).filter(
    m => m.status === 'DELAYED' || (m.status !== 'COMPLETED' && isPast(parseISO(m.targetDate)))
  );

  const criticalReasons: string[] = [];
  const attentionReasons: string[] = [];

  if (overduePercentage > 10) {
    criticalReasons.push(`Overdue tasks (${overduePercentage}%) exceeds critical threshold (>10%)`);
  }
  if (delayedMilestones.length > 0) {
    criticalReasons.push(`${delayedMilestones.length} milestone(s) delayed beyond target schedule`);
  }
  if (criticalTasksOverdue.length > 0) {
    criticalReasons.push(`${criticalTasksOverdue.length} critical priority task(s) overdue`);
  }
  if (blockedTasks >= 2) {
    criticalReasons.push(`${blockedTasks} tasks are currently in BLOCKED state`);
  }

  if (overduePercentage > 0 && overduePercentage <= 10) {
    attentionReasons.push(`${overdueTasks} task(s) are overdue (${overduePercentage}%)`);
  }
  if (blockedTasks === 1) {
    attentionReasons.push('1 task is BLOCKED by external dependencies');
  }
  if (waitingTasks > 1) {
    attentionReasons.push(`${waitingTasks} tasks are WAITING for external approvals/resources`);
  }

  let health: HealthStatus = 'HEALTHY';
  let reasons: string[] = [];

  if (criticalReasons.length > 0) {
    health = 'CRITICAL';
    reasons = criticalReasons;
  } else if (attentionReasons.length > 0) {
    health = 'ATTENTION';
    reasons = attentionReasons;
  } else {
    health = 'HEALTHY';
    reasons = ['All milestones and tasks are progressing on schedule.'];
  }

  return {
    health,
    reasons,
    metrics: {
      totalTasks,
      completedTasks,
      inProgressTasks,
      toDoTasks,
      overdueTasks,
      blockedTasks,
      waitingTasks,
      overduePercentage,
      completionPercentage,
    }
  };
}
