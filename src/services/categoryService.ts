import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { ProjectCategory } from '../types';

export const categoryService = {
  async fetchCategories(): Promise<ProjectCategory[]> {
    if (!isSupabaseConfigured()) {
      return [];
    }
    try {
      const { data, error } = await supabase
        .from('project_categories')
        .select('*')
        .order('display_order', { ascending: true })
        .order('name', { ascending: true });

      if (error || !data || data.length === 0) {
        return [];
      }

      return data.map((d: any) => ({
        id: d.id,
        code: d.code,
        name: d.name,
        description: d.description || '',
        status: (d.status as any) || 'ACTIVE',
        displayOrder: Number(d.display_order) || 1,
        createdAt: d.created_at,
        updatedAt: d.updated_at,
      }));
    } catch {
      return [];
    }
  },

  async createCategory(category: Partial<ProjectCategory>): Promise<ProjectCategory> {
    const newCategory: ProjectCategory = {
      id: category.id || `cat-${Date.now()}`,
      code: (category.code || '').trim().toUpperCase(),
      name: (category.name || '').trim(),
      description: (category.description || '').trim(),
      status: category.status || 'ACTIVE',
      displayOrder: Number(category.displayOrder) || 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('project_categories')
          .insert({
            code: newCategory.code,
            name: newCategory.name,
            description: newCategory.description,
            status: newCategory.status,
            display_order: newCategory.displayOrder,
          })
          .select()
          .single();

        if (!error && data) {
          newCategory.id = data.id;
        }
      } catch (e) {
        console.error('Error creating project category in Supabase:', e);
      }
    }

    return newCategory;
  },

  async updateCategory(categoryId: string, updates: Partial<ProjectCategory>): Promise<void> {
    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('project_categories')
          .update({
            code: updates.code ? updates.code.trim().toUpperCase() : undefined,
            name: updates.name ? updates.name.trim() : undefined,
            description: updates.description !== undefined ? updates.description.trim() : undefined,
            status: updates.status,
            display_order: updates.displayOrder !== undefined ? Number(updates.displayOrder) : undefined,
            updated_at: new Date().toISOString(),
          })
          .eq('id', categoryId);
      } catch (e) {
        console.error('Error updating project category in Supabase:', e);
      }
    }
  },

  async deleteCategory(categoryId: string): Promise<void> {
    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('project_categories')
          .delete()
          .eq('id', categoryId);
      } catch (e) {
        console.error('Error deleting project category in Supabase:', e);
      }
    }
  }
};
