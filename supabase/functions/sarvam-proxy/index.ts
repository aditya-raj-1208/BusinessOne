// Supabase Edge Function: sarvam-proxy
// Keeps SARVAM_API_KEY server-side and enforces clip size limits.
// Deploy with: supabase functions deploy sarvam-proxy

const MAX_AUDIO_BYTES = 2 * 1024 * 1024; // 2 MB (~30s clip cap)

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const sarvamKey = Deno.env.get('SARVAM_API_KEY');
  if (!sarvamKey) {
    return new Response(JSON.stringify({ error: 'SARVAM_API_KEY not configured on server' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const url = new URL(req.url);
    const action = url.searchParams.get('action') ?? 'stt';

    if (action === 'tts') {
      const body = await req.json();
      const res = await fetch('https://api.sarvam.ai/text-to-speech', {
        method: 'POST',
        headers: {
          'api-subscription-key': sarvamKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
      const data = await res.text();
      return new Response(data, {
        status: res.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // STT: forward multipart audio with 2MB limit
    const contentLength = Number(req.headers.get('content-length') ?? 0);
    if (contentLength > MAX_AUDIO_BYTES) {
      return new Response(JSON.stringify({ error: 'Audio clip exceeds 2MB limit' }), {
        status: 413,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const formData = await req.formData();
    const res = await fetch('https://api.sarvam.ai/speech-to-text', {
      method: 'POST',
      headers: { 'api-subscription-key': sarvamKey },
      body: formData,
    });

    const data = await res.text();
    return new Response(data, {
      status: res.status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Proxy error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
