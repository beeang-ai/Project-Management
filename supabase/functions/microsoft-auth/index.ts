// Supabase Edge Function: microsoft-auth
// Initiates Microsoft Entra ID OAuth 2.0 Flow with Least-Privilege Delegated Scopes
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { redirectUri, tenantId = 'common', userId } = await req.json();

    const clientId = Deno.env.get('MICROSOFT_CLIENT_ID') || 'mock-entra-client-id';
    
    // Delegated scopes for Microsoft Teams & Outlook Calendar
    const scopes = [
      'openid',
      'profile',
      'email',
      'offline_access',
      'User.Read',
      'OnlineMeetings.ReadWrite',
      'Calendars.ReadWrite'
    ].join(' ');

    const state = btoa(JSON.stringify({
      userId,
      random: crypto.randomUUID(),
      timestamp: Date.now(),
    }));

    const authUrl = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/authorize?` +
      new URLSearchParams({
        client_id: clientId,
        response_type: 'code',
        redirect_uri: redirectUri || 'https://localhost:5173/auth/microsoft/callback',
        response_mode: 'query',
        scope: scopes,
        state: state,
        prompt: 'select_account',
      }).toString();

    return new Response(
      JSON.stringify({ authUrl, state }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    );
  }
});
