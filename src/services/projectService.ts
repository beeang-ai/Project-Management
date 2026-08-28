import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Project, Milestone, ProjectMember } from '../types';

export const projectService = {
  async fetchProjects(): Promise<Project[]> {
    if (!isSupabaseConfigured()) {
      return [];
    }
    try {
      const { data: projectsData, error: projError } = await supabase
        .from('projects')
        .select(`
          *,
          milestones (*),
          project_members (*)
        `)
        .order('created_at', { ascending: false });

      if (projError || !projectsData || projectsData.length === 0) {
        return [];
      }

      return projectsData.map((p: any) => ({
        id: p.id,
        code: p.code,
        name: p.name,
        description: p.description || '',
        category: p.category,
        status: p.status,
        startDate: p.start_date,
        targetEndDate: p.target_end_date,
        managerId: p.manager_id,
        budget: Number(p.budget) || 0,
        spentBudget: Number(p.spent_budget) || 0,
        health: p.health,
        healthReason: p.health_reason,
        members: (p.project_members || []).map((m: any) => ({
          userId: m.user_id,
          role: m.role,
          joinedAt: m.joined_at,
        })),
        milestones: (p.milestones || []).map((ms: any) => ({
          id: ms.id,
          projectId: ms.project_id,
          title: ms.title,
          targetDate: ms.target_date,
          completedDate: ms.completed_date,
          status: ms.status,
          weightPercentage: Number(ms.weight_percentage) || 0,
        }))
      }));
    } catch {
      return [];
    }
  },

  async createProject(project: Partial<Project>): Promise<Project> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('projects')
          .insert({
            code: project.code,
            name: project.name,
            description: project.description,
            category: project.category,
            status: project.status || 'active',
            start_date: project.startDate,
            target_end_date: project.targetEndDate,
            manager_id: project.managerId,
            budget: project.budget || 0,
            spent_budget: project.spentBudget || 0,
            health: project.health || 'HEALTHY',
            health_reason: project.healthReason,
          })
          .select()
          .single();

        if (!error && data) {
          // Insert initial milestones if any
          if (project.milestones && project.milestones.length > 0) {
            await supabase.from('milestones').insert(
              project.milestones.map(m => ({
                project_id: data.id,
                title: m.title,
                target_date: m.targetDate,
                status: m.status || 'PENDING',
                weight_percentage: m.weightPercentage,
              }))
            );
          }

          // Insert members
          if (project.members && project.members.length > 0) {
            await supabase.from('project_members').insert(
              project.members.map(m => ({
                project_id: data.id,
                user_id: m.userId,
                role: m.role,
              }))
            );
          }
        }
      } catch (e) {
        console.error('Error inserting project to Supabase:', e);
      }
    }

    return {
      id: project.id || `proj-${Date.now()}`,
      code: project.code || `PRJ-${Math.floor(100 + Math.random() * 900)}`,
      name: project.name || 'Untitled Project',
      description: project.description || '',
      category: project.category || 'Digital Transformation',
      status: project.status || 'active',
      startDate: project.startDate || new Date().toISOString().split('T')[0],
      targetEndDate: project.targetEndDate || '2026-12-31',
      managerId: project.managerId || '',
      budget: project.budget || 0,
      spentBudget: project.spentBudget || 0,
      members: project.members || [],
      milestones: project.milestones || [],
      health: project.health || 'HEALTHY',
      healthReason: project.healthReason || 'Project baru dimulai.',
    };
  },

  async updateProject(projectId: string, updates: Partial<Project>): Promise<void> {
    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('projects')
          .update({
            name: updates.name,
            description: updates.description,
            category: updates.category,
            status: updates.status,
            start_date: updates.startDate,
            target_end_date: updates.targetEndDate,
            budget: updates.budget,
            spent_budget: updates.spentBudget,
            health: updates.health,
            health_reason: updates.healthReason,
            updated_at: new Date().toISOString(),
          })
          .eq('id', projectId);
      } catch (e) {
        console.error('Error updating project in Supabase:', e);
      }
    }
  }
};
