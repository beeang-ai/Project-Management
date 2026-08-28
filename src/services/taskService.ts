import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Task, TaskUpdate, TaskComment, TaskStatus } from '../types';
import { calculateTaskRisk } from './riskEngine';

export const taskService = {
  async fetchTasks(): Promise<Task[]> {
    if (!isSupabaseConfigured()) {
      return [];
    }
    try {
      const { data: tasksData, error } = await supabase
        .from('tasks')
        .select(`
          *,
          task_assignees (*),
          task_updates (*),
          task_comments (*),
          task_attachments (*),
          task_dependencies (*)
        `)
        .order('created_at', { ascending: false });

      if (error || !tasksData || tasksData.length === 0) {
        return [];
      }

      const parsedTasks: Task[] = tasksData.map((t: any) => {
        const directAssigneeIds = (t.task_assignees || [])
          .map((a: any) => a.user_id)
          .filter(Boolean);
        const resolvedAssigneeIds = directAssigneeIds.length > 0 
          ? directAssigneeIds 
          : (t.assignee_id ? [t.assignee_id] : []);
        const primaryAssigneeId = resolvedAssigneeIds[0] || t.assignee_id || '';

        const partialTask: Partial<Task> = {
          id: t.id,
          taskCode: t.task_code,
          title: t.title,
          description: t.description || '',
          projectId: t.project_id,
          milestoneId: t.milestone_id,
          assigneeId: primaryAssigneeId,
          assigneeIds: resolvedAssigneeIds,
          reviewerId: t.reviewer_id,
          createdById: t.created_by,
          priority: t.priority,
          status: t.status,
          startDate: t.start_date,
          dueDate: t.due_date,
          dueTime: t.due_time || '17:00',
          completedDate: t.completed_date,
          estimatedHours: Number(t.estimated_hours) || 0,
          actualHours: Number(t.actual_hours) || 0,
          progress: Number(t.progress) || 0,
          parentTaskId: t.parent_task_id,
          dependencyTaskIds: (t.task_dependencies || []).map((d: any) => d.depends_on_task_id),
          blockedReason: t.blocked_reason,
          waitingFor: t.waiting_for,
          sourceMeetingId: t.source_meeting_id,
          sourceActionItemId: t.source_action_item_id,
          isArchived: Boolean(t.is_archived),
          archivedAt: t.archived_at,
          dailyUpdates: (t.task_updates || []).map((u: any) => ({
            id: u.id,
            date: u.date,
            progress: u.progress,
            note: u.note,
            authorId: u.author_id,
            createdAt: u.created_at,
          })),
          comments: (t.task_comments || []).map((c: any) => ({
            id: c.id,
            authorId: c.author_id,
            text: c.text,
            createdAt: c.created_at,
          })),
          attachments: (t.task_attachments || []).map((a: any) => ({
            id: a.id,
            name: a.name,
            size: a.size || '1.0 MB',
            type: a.file_type || 'application/octet-stream',
            url: a.storage_url,
            uploadedBy: a.uploaded_by,
            uploadedAt: a.uploaded_at,
          })),
          createdAt: t.created_at,
          updatedAt: t.updated_at,
        };

        return {
          ...partialTask as Task,
          riskScore: calculateTaskRisk(partialTask, []),
        };
      });

      return parsedTasks;
    } catch {
      return [];
    }
  },

  async createTask(task: Partial<Task>): Promise<Task> {
    const rawAssigneeIds = Array.isArray(task.assigneeIds) && task.assigneeIds.length > 0
      ? Array.from(new Set(task.assigneeIds.filter(Boolean)))
      : (task.assigneeId ? [task.assigneeId] : []);
    const primaryAssigneeId = rawAssigneeIds[0] || task.assigneeId || '';

    let createdId = task.id || `task-${Date.now()}`;

    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('tasks')
          .insert({
            task_code: task.taskCode,
            title: task.title,
            description: task.description,
            project_id: task.projectId,
            milestone_id: task.milestoneId || null,
            assignee_id: primaryAssigneeId,
            reviewer_id: task.reviewerId || null,
            created_by: task.createdById,
            priority: task.priority,
            status: task.status || 'TO_DO',
            start_date: task.startDate,
            due_date: task.dueDate,
            due_time: task.dueTime || '17:00',
            estimated_hours: task.estimatedHours || 4,
            actual_hours: task.actualHours || 0,
            progress: task.progress || 0,
            blocked_reason: task.blockedReason || null,
            waiting_for: task.waitingFor || null,
            source_meeting_id: task.sourceMeetingId || null,
            source_action_item_id: task.sourceActionItemId || null,
            is_archived: false,
          })
          .select()
          .single();

        if (!error && data) {
          createdId = data.id;

          // Insert multiple assignees into junction table
          if (rawAssigneeIds.length > 0) {
            const assigneeRows = rawAssigneeIds.map(uid => ({
              task_id: data.id,
              user_id: uid,
              role: 'assignee'
            }));
            await supabase.from('task_assignees').upsert(assigneeRows, { onConflict: 'task_id,user_id' });
          }

          if (task.dependencyTaskIds && task.dependencyTaskIds.length > 0) {
            await supabase.from('task_dependencies').insert(
              task.dependencyTaskIds.map(depId => ({
                task_id: data.id,
                depends_on_task_id: depId,
              }))
            );
          }
        }
      } catch (e) {
        console.error('Error creating task in Supabase:', e);
      }
    }

    const newTask: Task = {
      id: createdId,
      taskCode: task.taskCode || `TASK-${Math.floor(100 + Math.random() * 900)}`,
      title: task.title || 'Untitled Task',
      description: task.description || '',
      projectId: task.projectId || '',
      milestoneId: task.milestoneId,
      assigneeId: primaryAssigneeId,
      assigneeIds: rawAssigneeIds,
      reviewerId: task.reviewerId,
      createdById: task.createdById || '',
      priority: task.priority || 'MEDIUM',
      status: task.status || 'TO_DO',
      startDate: task.startDate || new Date().toISOString().split('T')[0],
      dueDate: task.dueDate || new Date().toISOString().split('T')[0],
      dueTime: task.dueTime || '17:00',
      estimatedHours: task.estimatedHours || 4,
      actualHours: task.actualHours || 0,
      progress: task.progress || 0,
      dependencyTaskIds: task.dependencyTaskIds || [],
      blockedReason: task.blockedReason,
      waitingFor: task.waitingFor,
      sourceMeetingId: task.sourceMeetingId,
      sourceMeetingTitle: task.sourceMeetingTitle,
      sourceActionItemId: task.sourceActionItemId,
      isArchived: false,
      dailyUpdates: [],
      comments: [],
      attachments: [],
      riskScore: { score: 10, level: 'LOW', reasons: ['New task'] },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    newTask.riskScore = calculateTaskRisk(newTask, []);
    return newTask;
  },

  async updateTask(taskId: string, updates: Partial<Task>): Promise<void> {
    if (isSupabaseConfigured()) {
      try {
        const payload: Record<string, any> = {
          updated_at: new Date().toISOString(),
        };

        if (updates.title !== undefined) payload.title = updates.title;
        if (updates.description !== undefined) payload.description = updates.description;
        if (updates.projectId !== undefined) payload.project_id = updates.projectId;
        if (updates.milestoneId !== undefined) payload.milestone_id = updates.milestoneId;
        if (updates.reviewerId !== undefined) payload.reviewer_id = updates.reviewerId;
        if (updates.priority !== undefined) payload.priority = updates.priority;
        if (updates.status !== undefined) payload.status = updates.status;
        if (updates.startDate !== undefined) payload.start_date = updates.startDate;
        if (updates.dueDate !== undefined) payload.due_date = updates.dueDate;
        if (updates.dueTime !== undefined) payload.due_time = updates.dueTime;
        if (updates.completedDate !== undefined) payload.completed_date = updates.completedDate;
        if (updates.estimatedHours !== undefined) payload.estimated_hours = updates.estimatedHours;
        if (updates.actualHours !== undefined) payload.actual_hours = updates.actualHours;
        if (updates.progress !== undefined) payload.progress = updates.progress;
        if (updates.blockedReason !== undefined) payload.blocked_reason = updates.blockedReason;
        if (updates.waitingFor !== undefined) payload.waiting_for = updates.waitingFor;
        if (updates.isArchived !== undefined) payload.is_archived = updates.isArchived;
        if (updates.archivedAt !== undefined) payload.archived_at = updates.archivedAt;

        if (updates.assigneeIds && updates.assigneeIds.length > 0) {
          payload.assignee_id = updates.assigneeIds[0];
        } else if (updates.assigneeId !== undefined) {
          payload.assignee_id = updates.assigneeId;
        }

        await supabase
          .from('tasks')
          .update(payload)
          .eq('id', taskId);

        // Synchronize task_assignees junction table
        if (updates.assigneeIds) {
          const uniqueIds = Array.from(new Set(updates.assigneeIds.filter(Boolean)));
          await supabase.from('task_assignees').delete().eq('task_id', taskId);
          if (uniqueIds.length > 0) {
            const rows = uniqueIds.map(uid => ({
              task_id: taskId,
              user_id: uid,
              role: 'assignee'
            }));
            await supabase.from('task_assignees').insert(rows);
          }
        } else if (updates.assigneeId) {
          await supabase.from('task_assignees').delete().eq('task_id', taskId);
          await supabase.from('task_assignees').insert([{
            task_id: taskId,
            user_id: updates.assigneeId,
            role: 'assignee'
          }]);
        }
      } catch (e) {
        console.error('Error updating task in Supabase:', e);
      }
    }
  },

  async archiveTask(taskId: string): Promise<void> {
    const now = new Date().toISOString();
    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('tasks')
          .update({
            is_archived: true,
            archived_at: now,
            updated_at: now,
          })
          .eq('id', taskId);
      } catch (e) {
        console.error('Error archiving task in Supabase:', e);
      }
    }
  },

  async restoreTask(taskId: string): Promise<void> {
    const now = new Date().toISOString();
    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('tasks')
          .update({
            is_archived: false,
            archived_at: null,
            updated_at: now,
          })
          .eq('id', taskId);
      } catch (e) {
        console.error('Error restoring task in Supabase:', e);
      }
    }
  },

  async addDailyUpdate(taskId: string, authorId: string, progress: number, note: string): Promise<void> {
    if (isSupabaseConfigured()) {
      try {
        await supabase.from('task_updates').insert({
          task_id: taskId,
          author_id: authorId,
          progress,
          note,
          date: new Date().toISOString().split('T')[0],
        });

        await supabase
          .from('tasks')
          .update({
            progress,
            status: progress >= 100 ? 'DONE' : undefined,
            completed_date: progress >= 100 ? new Date().toISOString() : undefined,
            updated_at: new Date().toISOString(),
          })
          .eq('id', taskId);
      } catch (e) {
        console.error('Error adding daily update in Supabase:', e);
      }
    }
  },

  async addComment(taskId: string, authorId: string, text: string): Promise<void> {
    if (isSupabaseConfigured()) {
      try {
        await supabase.from('task_comments').insert({
          task_id: taskId,
          author_id: authorId,
          text,
        });
      } catch (e) {
        console.error('Error adding comment in Supabase:', e);
      }
    }
  },

  async deleteTask(taskId: string): Promise<void> {
    if (isSupabaseConfigured()) {
      try {
        await supabase.from('tasks').delete().eq('id', taskId);
      } catch (e) {
        console.error('Error deleting task in Supabase:', e);
      }
    }
  }
};
