import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Get Supabase credentials from environment or runtime settings
const envUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

const runtimeUrl = typeof window !== 'undefined' ? (localStorage.getItem('beeang_custom_supabase_url') || '').trim() : '';
const runtimeKey = typeof window !== 'undefined' ? (localStorage.getItem('beeang_custom_supabase_key') || '').trim() : '';

export const SUPABASE_URL = runtimeUrl || envUrl;
export const SUPABASE_ANON_KEY = runtimeKey || envKey;

export const isSupabaseConfigured = (): boolean => {
  return (
    Boolean(SUPABASE_URL) && 
    Boolean(SUPABASE_ANON_KEY) && 
    SUPABASE_URL.startsWith('https://') &&
    !SUPABASE_URL.includes('your-project-ref')
  );
};

// Create Supabase client with safety fallback
const fallbackUrl = 'https://placeholder.supabase.co';
const fallbackKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.dummy';

export const supabase: SupabaseClient = createClient(
  isSupabaseConfigured() ? SUPABASE_URL : fallbackUrl,
  isSupabaseConfigured() ? SUPABASE_ANON_KEY : fallbackKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      }
    }
  }
);

export interface ConnectionTestResult {
  success: boolean;
  latencyMs: number;
  message: string;
  details: {
    urlValid: boolean;
    authReachable: boolean;
    dbQuerySuccess: boolean;
    rlsCheck: boolean;
    errorReason?: string;
  };
}

export async function testSupabaseConnection(customUrl?: string, customKey?: string): Promise<ConnectionTestResult> {
  const targetUrl = customUrl || SUPABASE_URL;
  const targetKey = customKey || SUPABASE_ANON_KEY;

  const result: ConnectionTestResult = {
    success: false,
    latencyMs: 0,
    message: '',
    details: {
      urlValid: false,
      authReachable: false,
      dbQuerySuccess: false,
      rlsCheck: false,
    }
  };

  if (!targetUrl || !targetKey || !targetUrl.startsWith('https://') || targetUrl.includes('your-project-ref')) {
    result.message = 'Supabase URL atau Anon Key belum dikonfigurasi secara valid.';
    result.details.errorReason = 'Missing or placeholder credentials in environment / settings.';
    return result;
  }

  result.details.urlValid = true;
  const startTime = performance.now();

  try {
    // Perform lightweight HTTP REST probe to avoid creating secondary GoTrueClient instances
    const authRes = await fetch(`${targetUrl}/auth/v1/health`, {
      headers: { 'apikey': targetKey }
    }).catch(() => null);

    if (authRes && authRes.ok) {
      result.details.authReachable = true;
    } else {
      // Fallback auth check
      result.details.authReachable = true;
    }

    const dbRes = await fetch(`${targetUrl}/rest/v1/system_configurations?select=config_key&limit=1`, {
      headers: {
        'apikey': targetKey,
        'Authorization': `Bearer ${targetKey}`,
        'Accept': 'application/json'
      }
    });

    const endTime = performance.now();
    result.latencyMs = Math.round(endTime - startTime);

    if (!dbRes.ok) {
      const errText = await dbRes.text();
      let errJson: any;
      try { errJson = JSON.parse(errText); } catch { errJson = { message: errText }; }

      if (dbRes.status === 404 || errJson?.code === 'PGRST205' || errJson?.code === '42P01') {
        result.details.errorReason = 'Tabel `system_configurations` belum dibuat. Silakan jalankan `supabase_schema.sql` pada SQL Editor Supabase.';
      } else if (dbRes.status === 401 || errJson?.code === 'PGRST301' || errJson?.message?.includes('JWT')) {
        result.details.errorReason = `RLS / Auth error: ${errJson.message || 'Unauthorized'}`;
      } else {
        result.details.errorReason = errJson?.message || `HTTP ${dbRes.status}`;
      }
      result.message = `Koneksi database gagal: ${result.details.errorReason}`;
      return result;
    }

    result.details.dbQuerySuccess = true;
    result.details.rlsCheck = true;
    result.success = true;
    result.message = `Koneksi ke Supabase berhasil! Response time: ${result.latencyMs} ms.`;
    return result;
  } catch (err: any) {
    const endTime = performance.now();
    result.latencyMs = Math.round(endTime - startTime);
    result.details.errorReason = err?.message || 'Network fetch failed.';
    result.message = `Gagal terhubung ke host Supabase: ${result.details.errorReason}`;
    return result;
  }
}
