// Supabase Edge Function: microsoft-webhook
// Receives Microsoft Graph Change Notifications / Webhooks with validation token handshake
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

serve(async (req) => {
  const url = new URL(req.url);

  // 1. Webhook Validation Handshake (Microsoft Graph Subscription Setup)
  const validationToken = url.searchParams.get('validationToken');
  if (validationToken) {
    return new Response(validationToken, {
      status: 200,
      headers: { 'Content-Type': 'text/plain' },
    });
  }

  // 2. Notification Processing
  try {
    const payload = await req.json();
    const notifications = payload.value || [];

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    for (const notif of notifications) {
      // Validate clientState to prevent forged events
      const expectedClientState = Deno.env.get('MICROSOFT_WEBHOOK_CLIENT_STATE') || 'beeang-secure-state';
      if (notif.clientState && notif.clientState !== expectedClientState) {
        console.warn('Invalid webhook clientState received:', notif.clientState);
        continue;
      }

      // Log notification received
      await supabase.from('meeting_sync_logs').insert({
        action: 'WEBHOOK_EVENT',
        created_count: 0,
        updated_count: 1,
        cancelled_count: 0,
        failed_count: 0,
        status: 'SUCCESS',
        message: `Graph Change Notification [${notif.changeType}] for resource ${notif.resource}`,
      });
    }

    // Return 202 Accepted immediately to satisfy Graph timeout constraints
    return new Response('Accepted', { status: 202 });
  } catch (error) {
    console.error('Error processing Graph webhook:', error);
    return new Response('Error', { status: 500 });
  }
});
