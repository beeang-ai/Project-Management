import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://mtkleptunmeibkhzqxfq.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_nbMJBxWpSY749izaOv0d9g_eLTdWMkr';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function check() {
  const { data: profiles, error } = await supabase.from('profiles').select('*');
  console.log('Profiles query result:', { count: profiles?.length, error });
  if (profiles) {
    console.log('Existing profiles:', profiles.map(p => ({ id: p.id, email: p.email, full_name: p.full_name, role: p.role, status: p.status })));
  }

  const targetEmail = 'ang.sukarno@gmail.com';
  const target = profiles?.find(p => p.email?.toLowerCase() === targetEmail.toLowerCase());

  if (target) {
    console.log('Target found:', target);
    if (target.role !== 'admin') {
      const { data: upd, error: updErr } = await supabase
        .from('profiles')
        .update({ role: 'admin', updated_at: new Date().toISOString() })
        .eq('id', target.id)
        .select();
      console.log('Updated to admin:', updErr || upd);
    } else {
      console.log('Target is ALREADY admin in DB');
    }
  } else {
    console.log(`Target ${targetEmail} not yet in profiles.`);
  }
}

check();
