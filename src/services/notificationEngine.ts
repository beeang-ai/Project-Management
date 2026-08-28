import { Task, AppNotification, Project } from '../types';
import { differenceInCalendarDays, parseISO, isPast, isToday } from 'date-fns';

export function generateSystemNotifications(
  currentUserId: string,
  tasks: Task[],
  projects: Project[]
): AppNotification[] {
  const notifications: AppNotification[] = [];
  const now = new Date();

  // User's assigned tasks
  const myTasks = tasks.filter(t => t.assigneeId === currentUserId && t.status !== 'DONE' && t.status !== 'CANCELLED');
  
  // 1. Morning Summary Notification
  const overdueCount = myTasks.filter(t => isPast(parseISO(t.dueDate)) && !isToday(parseISO(t.dueDate))).length;
  const dueTodayCount = myTasks.filter(t => isToday(parseISO(t.dueDate))).length;
  const criticalCount = myTasks.filter(t => t.priority === 'CRITICAL').length;

  if (myTasks.length > 0) {
    notifications.push({
      id: `morning-${now.toISOString().split('T')[0]}`,
      userId: currentUserId,
      title: '🌅 Morning Briefing & Reminder',
      message: `Good morning. Anda memiliki ${myTasks.length} task aktif hari ini, ${overdueCount} overdue, dan ${criticalCount} task dengan deadline kritis.`,
      category: 'SYSTEM',
      level: overdueCount > 0 ? 'WARNING' : 'INFO',
      isRead: false,
      createdAt: new Date().toISOString(),
    });
  }

  // 2. Deadline Warnings (H-3, H-1, Hari H, H+1) & Escalations
  myTasks.forEach(task => {
    try {
      const dueDate = parseISO(task.dueDate);
      const daysDiff = differenceInCalendarDays(dueDate, now);

      if (daysDiff === 3) {
        notifications.push({
          id: `warn-h3-${task.id}`,
          userId: currentUserId,
          title: '⏳ Deadline Reminder (H-3)',
          message: `Task "${task.title}" akan jatuh tempo dalam 3 hari.`,
          category: 'DEADLINE',
          level: 'INFO',
          isRead: false,
          createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
          relatedTaskId: task.id,
          relatedProjectId: task.projectId,
        });
      } else if (daysDiff === 1) {
        notifications.push({
          id: `warn-h1-${task.id}`,
          userId: currentUserId,
          title: '⚠️ Deadline Warning (H-1)',
          message: `Task "${task.title}" jatuh tempo BESOK. Pastikan blocker sudah teresolusi.`,
          category: 'DEADLINE',
          level: 'WARNING',
          isRead: false,
          createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
          relatedTaskId: task.id,
          relatedProjectId: task.projectId,
        });
      } else if (isToday(dueDate)) {
        notifications.push({
          id: `warn-h0-${task.id}`,
          userId: currentUserId,
          title: '🔴 Due Today (Hari H)',
          message: `Task "${task.title}" harus diselesaikan hari ini (Target: ${task.dueTime || '17:00'}).`,
          category: 'DEADLINE',
          level: 'CRITICAL',
          isRead: false,
          createdAt: new Date(Date.now() - 3600000 * 1).toISOString(),
          relatedTaskId: task.id,
          relatedProjectId: task.projectId,
        });
      } else if (daysDiff < 0) {
        const overdueDays = Math.abs(daysDiff);
        
        let escalationMsg = '';
        let level: 'WARNING' | 'CRITICAL' = 'WARNING';
        let escalationDay = overdueDays;

        if (overdueDays === 1) {
          escalationMsg = `Task "${task.title}" melewati deadline 1 hari. [Level 1: Assignee Alert]`;
          level = 'WARNING';
        } else if (overdueDays === 2) {
          escalationMsg = `Task "${task.title}" overdue 2 hari. Notifikasi diteruskan ke Project Manager. [Level 2: PM Notify]`;
          level = 'WARNING';
        } else if (overdueDays === 3) {
          escalationMsg = `⚠️ ESCALATION: Task "${task.title}" overdue 3 hari. Eskalasi otomatis ke Project Manager untuk review blocker.`;
          level = 'CRITICAL';
        } else {
          escalationMsg = `🚨 CRITICAL ESCALATION: Task "${task.title}" overdue ${overdueDays} hari. Alert dilaporkan ke Portfolio Management.`;
          level = 'CRITICAL';
        }

        notifications.push({
          id: `esc-${overdueDays}-${task.id}`,
          userId: currentUserId,
          title: overdueDays >= 3 ? '🚨 Escalation Alert' : '🔴 Overdue Warning',
          message: escalationMsg,
          category: overdueDays >= 3 ? 'ESCALATION' : 'OVERDUE',
          level,
          isRead: false,
          createdAt: new Date().toISOString(),
          escalationDay,
          relatedTaskId: task.id,
          relatedProjectId: task.projectId,
        });
      }
    } catch {
      // ignore date parse errors
    }
  });

  // 3. Blocked task alerts
  const blockedTasks = tasks.filter(t => t.status === 'BLOCKED');
  blockedTasks.forEach(t => {
    notifications.push({
      id: `block-${t.id}`,
      userId: currentUserId,
      title: '⛔ Task Blocked Alert',
      message: `Task "${t.title}" terhambat: "${t.blockedReason || 'Unknown blocker'}". Perlu intervensi.`,
      category: 'TASK',
      level: 'WARNING',
      isRead: false,
      createdAt: new Date(Date.now() - 7200000).toISOString(),
      relatedTaskId: t.id,
      relatedProjectId: t.projectId,
    });
  });

  return notifications;
}
