import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { User, UserRole, UserStatus } from '../types';

export const DEFAULT_AVATAR = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150';

export interface AuthSessionResult {
  user: User | null;
  error: string | null;
  requiresEmailVerification?: boolean;
}

export const authService = {
  /**
   * Listen to Supabase Auth state transitions
   */
  onAuthStateChange(callback: (event: string, session: any, user: User | null) => void) {
    if (!isSupabaseConfigured()) {
      return { data: { subscription: { unsubscribe: () => {} } } };
    }

    return supabase.auth.onAuthStateChange(async (event, session) => {
      let profile: User | null = null;
      if (session?.user) {
        profile = await this.getCurrentProfile();
        if (profile?.status === 'INACTIVE' || profile?.status === 'SUSPENDED') {
          await this.signOut();
          profile = null;
        }
      }
      callback(event, session, profile);
    });
  },

  /**
   * Get Current Authenticated Profile with Automatic Bootstrap
   */
  async getCurrentProfile(): Promise<User | null> {
    if (!isSupabaseConfigured()) {
      const saved = localStorage.getItem('beeang_current_auth_profile');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          return null;
        }
      }
      return null;
    }

    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) return null;

      // 1. Try to fetch from profiles
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      // 2. If profile is missing (e.g. after Delete All Data), bootstrap profile automatically
      if (error || !data) {
        console.log('[authService] Profile missing for auth user. Bootstrapping profile for:', user.id);
        const bootstrapped = await this.bootstrapProfile(user);
        return bootstrapped;
      }

      const mapped: User = {
        id: data.id,
        name: data.full_name,
        displayName: data.display_name || data.full_name,
        email: data.email,
        employeeCode: data.employee_code || '',
        avatar: data.avatar_url || DEFAULT_AVATAR,
        role: (data.role || 'member') as UserRole,
        status: (data.status || 'ACTIVE') as UserStatus,
        department: data.department || 'Digital Transformation',
        jobTitle: data.job_title || 'Team Member',
        position: data.position || data.job_title || 'Specialist',
        timezone: data.timezone || 'Asia/Jakarta',
        notificationEnabled: data.notification_enabled ?? true,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      };

      if (typeof window !== 'undefined') {
        localStorage.setItem('beeang_current_auth_profile', JSON.stringify(mapped));
      }

      return mapped;
    } catch (err) {
      console.error('[authService] Error fetching current profile:', err);
      return null;
    }
  },

  /**
   * Bootstrap profile if missing after Delete All Data or external Auth creation
   */
  async bootstrapProfile(authUser: any): Promise<User> {
    const meta = authUser.user_metadata || {};
    const fullName = meta.full_name || authUser.email?.split('@')[0] || 'User';
    const email = authUser.email || '';
    const role: UserRole = (meta.role === 'admin' || email.toLowerCase() === 'ang.sukarno@gmail.com' ? 'admin' : (meta.role || 'member')) as UserRole;
    const employeeCode = meta.employee_code || `EMP-${Math.floor(Math.random() * 900000 + 100000)}`;

    const newProfile: User = {
      id: authUser.id,
      name: fullName,
      displayName: meta.display_name || fullName,
      email,
      employeeCode,
      avatar: meta.avatar_url || DEFAULT_AVATAR,
      role,
      status: 'ACTIVE',
      department: meta.department || 'Digital Transformation',
      jobTitle: meta.job_title || 'Team Member',
      position: meta.position || 'Specialist',
      timezone: 'Asia/Jakarta',
      notificationEnabled: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (isSupabaseConfigured()) {
      try {
        await supabase.from('profiles').upsert({
          id: newProfile.id,
          full_name: newProfile.name,
          display_name: newProfile.displayName,
          email: newProfile.email,
          employee_code: newProfile.employeeCode,
          avatar_url: newProfile.avatar,
          role: newProfile.role,
          status: newProfile.status,
          department: newProfile.department,
          job_title: newProfile.jobTitle,
          position: newProfile.position,
          timezone: newProfile.timezone,
          notification_enabled: newProfile.notificationEnabled,
          updated_at: new Date().toISOString()
        });
      } catch (err) {
        console.warn('[authService] Could not persist bootstrapped profile to Supabase:', err);
      }
    }

    return newProfile;
  },

  /**
   * Fetch All Users / Profiles for Master Data
   */
  async fetchProfiles(): Promise<User[]> {
    if (!isSupabaseConfigured()) {
      return [];
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error || !data || data.length === 0) {
        return [];
      }

      return data.map((d: any) => ({
        id: d.id,
        name: d.full_name,
        displayName: d.display_name || d.full_name,
        email: d.email,
        employeeCode: d.employee_code || '',
        avatar: d.avatar_url || DEFAULT_AVATAR,
        role: (d.role || 'member') as UserRole,
        status: (d.status || 'ACTIVE') as UserStatus,
        department: d.department || 'Digital Transformation',
        jobTitle: d.job_title || 'Team Member',
        position: d.position || d.job_title || 'Specialist',
        timezone: d.timezone || 'Asia/Jakarta',
        notificationEnabled: d.notification_enabled ?? true,
        createdAt: d.created_at,
        updatedAt: d.updated_at,
      }));
    } catch {
      return [];
    }
  },

  /**
   * Sign In with Email and Password
   */
  async signIn(email: string, password: string): Promise<AuthSessionResult> {
    if (!isSupabaseConfigured()) {
      return { user: null, error: 'Supabase URL & Anon Key belum dikonfigurasi.' };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ 
        email: email.trim().toLowerCase(), 
        password 
      });

      if (error) {
        if (error.message.toLowerCase().includes('email not confirmed')) {
          return { 
            user: null, 
            error: 'Email Anda belum diverifikasi. Silakan periksa inbox / spam email Anda.',
            requiresEmailVerification: true
          };
        }
        if (error.message.toLowerCase().includes('invalid login credentials')) {
          return { user: null, error: 'Email atau password yang Anda masukkan salah.' };
        }
        return { user: null, error: error.message };
      }

      if (!data.user) {
        return { user: null, error: 'User autentikasi tidak ditemukan.' };
      }

      const profile = await this.getCurrentProfile();
      if (profile?.status === 'INACTIVE') {
        await supabase.auth.signOut();
        if (typeof window !== 'undefined') {
          localStorage.removeItem('beeang_current_auth_profile');
        }
        return { 
          user: null, 
          error: 'Akun Anda saat ini tidak aktif. Silakan hubungi administrator untuk mengaktifkan kembali akun Anda.' 
        };
      }

      if (profile?.status === 'SUSPENDED') {
        await supabase.auth.signOut();
        if (typeof window !== 'undefined') {
          localStorage.removeItem('beeang_current_auth_profile');
        }
        return { user: null, error: 'Akun Anda sedang ditangguhkan (SUSPENDED). Silakan hubungi Administrator.' };
      }

      return { user: profile, error: null };
    } catch (err: any) {
      return { user: null, error: err?.message || 'Login gagal.' };
    }
  },

  /**
   * Sign Up New User (Role default = member, status = ACTIVE)
   */
  async signUp(
    email: string, 
    password: string, 
    fullName: string, 
    options?: {
      department?: string;
      position?: string;
      employeeCode?: string;
    }
  ): Promise<AuthSessionResult> {
    if (!isSupabaseConfigured()) {
      return { user: null, error: 'Supabase URL & Anon Key belum dikonfigurasi.' };
    }

    try {
      const trimmedEmail = email.trim().toLowerCase();
      const empCode = options?.employeeCode || `EMP-${Math.floor(Math.random() * 900000 + 100000)}`;

      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            display_name: fullName.trim(),
            employee_code: empCode,
            role: 'member', // Default strictly member
            department: options?.department || 'Digital Transformation',
            job_title: options?.position || 'Specialist',
            position: options?.position || 'Specialist',
            avatar_url: DEFAULT_AVATAR
          }
        }
      });

      if (error) {
        if (error.message.toLowerCase().includes('already registered')) {
          return { user: null, error: 'Email ini sudah terdaftar. Silakan gunakan menu Login.' };
        }
        return { user: null, error: error.message };
      }

      if (!data.user) {
        return { user: null, error: 'Pendaftaran gagal.' };
      }

      // Check if email confirmation is required by Supabase
      if (data.session === null && data.user.identities && data.user.identities.length > 0) {
        return { 
          user: null, 
          error: null, 
          requiresEmailVerification: true 
        };
      }

      // Upsert profile record
      await supabase.from('profiles').upsert({
        id: data.user.id,
        full_name: fullName.trim(),
        display_name: fullName.trim(),
        email: trimmedEmail,
        employee_code: empCode,
        avatar_url: DEFAULT_AVATAR,
        role: 'member',
        status: 'ACTIVE',
        department: options?.department || 'Digital Transformation',
        job_title: options?.position || 'Specialist',
        position: options?.position || 'Specialist',
        timezone: 'Asia/Jakarta',
        notification_enabled: true
      });

      const profile = await this.getCurrentProfile();
      return { user: profile, error: null };
    } catch (err: any) {
      return { user: null, error: err?.message || 'Pendaftaran gagal.' };
    }
  },

  /**
   * Request Password Reset for Email
   */
  async resetPasswordForEmail(email: string): Promise<{ success: boolean; error: string | null }> {
    if (!isSupabaseConfigured()) {
      return { success: false, error: 'Supabase belum dikonfigurasi.' };
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: window.location.origin
      });

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, error: null };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Permintaan reset password gagal.' };
    }
  },

  /**
   * Update User Password (used during recovery link or profile security change)
   */
  async updateUserPassword(newPassword: string): Promise<{ success: boolean; error: string | null }> {
    if (!isSupabaseConfigured()) {
      return { success: false, error: 'Supabase belum dikonfigurasi.' };
    }

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, error: null };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Gagal mengubah password.' };
    }
  },

  /**
   * Check if current page was opened from recovery email link
   */
  isRecoveryFlow(): boolean {
    if (typeof window === 'undefined') return false;
    const hash = window.location.hash || '';
    const search = window.location.search || '';
    return hash.includes('type=recovery') || search.includes('type=recovery');
  },

  /**
   * Update Profile Details for Current User
   */
  async updateProfile(userId: string, updates: Partial<User>): Promise<{ success: boolean; error: string | null }> {
    if (!isSupabaseConfigured()) {
      return { success: true, error: null };
    }

    try {
      const payload: Record<string, any> = {
        updated_at: new Date().toISOString()
      };

      if (updates.name !== undefined) payload.full_name = updates.name;
      if (updates.displayName !== undefined) payload.display_name = updates.displayName;
      if (updates.avatar !== undefined) payload.avatar_url = updates.avatar;
      if (updates.department !== undefined) payload.department = updates.department;
      if (updates.jobTitle !== undefined) payload.job_title = updates.jobTitle;
      if (updates.position !== undefined) payload.position = updates.position;
      if (updates.employeeCode !== undefined) payload.employee_code = updates.employeeCode;
      if (updates.timezone !== undefined) payload.timezone = updates.timezone;
      if (updates.notificationEnabled !== undefined) payload.notification_enabled = updates.notificationEnabled;

      const { error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', userId);

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, error: null };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Gagal menyimpan profil.' };
    }
  },

  /**
   * Get Initial Session on App Mount
   */
  async getInitialSession(): Promise<{ user: User | null; session: any }> {
    if (!isSupabaseConfigured()) {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('beeang_current_auth_profile') : null;
      if (saved) {
        try {
          return { user: JSON.parse(saved), session: null };
        } catch {
          return { user: null, session: null };
        }
      }
      return { user: null, session: null };
    }

    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (error || !session?.user) {
        return { user: null, session: null };
      }
      const profile = await this.getCurrentProfile();
      if (profile?.status === 'INACTIVE' || profile?.status === 'SUSPENDED') {
        await this.signOut();
        return { user: null, session: null };
      }
      return { user: profile, session };
    } catch (err) {
      console.warn('[authService] getInitialSession error:', err);
      return { user: null, session: null };
    }
  },

  /**
   * Sign Out
   */
  async signOut(): Promise<{ success: boolean; error: string | null }> {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('beeang_current_auth_profile');
    }
    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase.auth.signOut();
        if (error) {
          console.error('[authService] Supabase signOut error:', error);
          return { success: false, error: error.message };
        }
      } catch (err: any) {
        console.warn('[authService] Sign out exception:', err);
        return { success: false, error: err?.message || 'Gagal melakukan sign out.' };
      }
    }
    return { success: true, error: null };
  }
};
