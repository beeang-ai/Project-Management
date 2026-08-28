import { Task, DeadlineRisk } from '../types';
import { differenceInCalendarDays, parseISO, isPast, isToday } from 'date-fns';

export function calculateTaskRisk(task: Partial<Task>, allTasks: Task[] = []): DeadlineRisk {
  if (task.status === 'DONE' || task.status === 'CANCELLED') {
    return {
      score: 0,
      level: 'LOW',
      reasons: ['Task is completed/closed']
    };
  }

  let score = 0;
  const reasons: string[] = [];

  const now = new Date();
  let daysDiff = 999;
  let isOverdue = false;
  let isDueToday = false;

  if (task.dueDate) {
    try {
      const dueDate = parseISO(task.dueDate);
      daysDiff = differenceInCalendarDays(dueDate, now);
      isOverdue = isPast(dueDate) && !isToday(dueDate);
      isDueToday = isToday(dueDate);
    } catch {
      // Fallback
    }
  }

  // 1. Proximity factor
  if (isOverdue) {
    score += 45;
    reasons.push(`Task overdue by ${Math.abs(daysDiff)} days`);
  } else if (isDueToday) {
    score += 30;
    reasons.push('Deadline is today');
  } else if (daysDiff <= 2) {
    score += 20;
    reasons.push(`Deadline approaching in ${daysDiff} day(s)`);
  } else if (daysDiff <= 5) {
    score += 10;
  }

  // 2. Priority factor
  if (task.priority === 'CRITICAL') {
    score += 25;
    reasons.push('Critical priority task');
  } else if (task.priority === 'HIGH') {
    score += 18;
    reasons.push('High priority task');
  } else if (task.priority === 'MEDIUM') {
    score += 8;
  }

  // 3. Progress gap factor
  const progress = task.progress ?? 0;
  if ((isDueToday || daysDiff <= 1) && progress < 40) {
    score += 25;
    reasons.push(`Low progress (${progress}%) near deadline`);
  } else if (daysDiff <= 3 && progress === 0) {
    score += 18;
    reasons.push('Work has not started (0%)');
  }

  // 4. Status factor (Blocked / Waiting)
  if (task.status === 'BLOCKED') {
    score += 25;
    reasons.push(`Blocked: ${task.blockedReason || 'Reason unspecified'}`);
  } else if (task.status === 'WAITING') {
    score += 15;
    reasons.push(`Waiting for: ${task.waitingFor || 'External response'}`);
  }

  // 5. Dependency check
  if (task.dependencyTaskIds && task.dependencyTaskIds.length > 0) {
    const uncompletedDeps = allTasks.filter(
      t => task.dependencyTaskIds?.includes(t.id) && t.status !== 'DONE'
    );
    if (uncompletedDeps.length > 0) {
      score += 20;
      reasons.push(`Blocked by ${uncompletedDeps.length} dependent task(s) (${uncompletedDeps.map(d => d.taskCode).join(', ')})`);
    }
  }

  // Normalize score
  score = Math.min(100, Math.max(0, score));

  let level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'LOW';
  if (score >= 75) {
    level = 'CRITICAL';
  } else if (score >= 50) {
    level = 'HIGH';
  } else if (score >= 25) {
    level = 'MEDIUM';
  }

  if (reasons.length === 0) {
    reasons.push('On track with reasonable timeline');
  }

  return { score, level, reasons };
}
