// Supabase Edge Function: microsoft-disconnect
// Disconnects Teams Integration, removes subscriptions, preserves historical meeting records
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { userId } = await req.json();

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // 1. Remove subscriptions
    await supabase.from('graph_subscriptions').delete().eq('user_id', userId);

    // 2. Set status to DISCONNECTED
    await supabase
      .from('meeting_integrations')
      .update({
        status: 'DISCONNECTED',
        access_token_reference: null,
        refresh_token_reference: null,
        last_sync_status: 'IDLE',
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId);

    // 3. Log disconnection
    await supabase.from('meeting_sync_logs').insert({
      user_id: userId,
      action: 'DISCONNECT',
      created_count: 0,
      updated_count: 0,
      cancelled_count: 0,
      failed_count: 0,
      status: 'SUCCESS',
      message: 'User disconnected Microsoft Teams integration. Historical meeting records preserved.',
    });

    return new Response(
      JSON.stringify({ success: true, message: 'Microsoft Teams successfully disconnected' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    );
  }
});
