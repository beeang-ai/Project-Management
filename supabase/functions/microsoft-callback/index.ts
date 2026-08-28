// Supabase Edge Function: microsoft-callback
// Exchanges OAuth Code for Tokens, Verifies Identity, Stores Metadata securely in Supabase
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
    const { code, redirectUri, state } = await req.json();

    if (!code) {
      throw new Error('Authorization code is required');
    }

    const parsedState = JSON.parse(atob(state));
    const userId = parsedState.userId;

    const clientId = Deno.env.get('MICROSOFT_CLIENT_ID') || 'mock-entra-client-id';
    const clientSecret = Deno.env.get('MICROSOFT_CLIENT_SECRET') || 'mock-entra-secret';
    const tenantId = Deno.env.get('MICROSOFT_TENANT_ID') || 'common';

    // 1. Token Exchange with Microsoft Identity Platform
    const tokenResponse = await fetch(`https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code: code,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok) {
      throw new Error(tokenData.error_description || 'Failed to exchange authorization code');
    }

    // 2. Fetch User Profile from Microsoft Graph
    const profileRes = await fetch('https://graph.microsoft.com/v1.0/me', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = await profileRes.json();

    // 3. Initialize Supabase Admin Client to securely store metadata
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // 4. Upsert Meeting Integration Record
    const { error: upsertError } = await supabase
      .from('meeting_integrations')
      .upsert({
        user_id: userId,
        provider: 'MICROSOFT_TEAMS',
        provider_user_id: profile.id,
        tenant_id: tenantId,
        account_email: profile.mail || profile.userPrincipalName,
        account_display_name: profile.displayName,
        status: 'CONNECTED',
        sync_mode: 'AUTOMATIC',
        import_teams_meetings: true,
        import_outlook_calendar: true,
        sync_meeting_updates: true,
        sync_cancellations: true,
        sync_participants: true,
        default_meeting_source: 'MICROSOFT_TEAMS',
        access_token_reference: 'vault:encrypted-ref',
        refresh_token_reference: 'vault:encrypted-ref',
        last_sync_at: new Date().toISOString(),
        last_sync_status: 'SUCCESS',
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id,provider' });

    if (upsertError) {
      throw new Error(upsertError.message);
    }

    return new Response(
      JSON.stringify({
        success: true,
        account: {
          email: profile.mail || profile.userPrincipalName,
          displayName: profile.displayName,
          id: profile.id,
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    );
  }
});
