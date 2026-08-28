import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://mtkleptunmeibkhzqxfq.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_nbMJBxWpSY749izaOv0d9g_eLTdWMkr';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function verify() {
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('email', 'ang.sukarno@gmail.com')
    .single();

  console.log('Verification of ang.sukarno@gmail.com in Supabase profiles:');
  console.log('Error:', error);
  console.log('Profile Data:', {
    id: profile?.id,
    email: profile?.email,
    full_name: profile?.full_name,
    role: profile?.role,
    status: profile?.status,
    job_title: profile?.job_title,
    department: profile?.department,
    updated_at: profile?.updated_at
  });
}

verify();
