import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { callId } = await req.json();

    if (!callId) {
      return new Response(
        JSON.stringify({ error: 'Call ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { data: call, error: callError } = await supabaseAdmin
      .from('calls')
      .select('*, businesses!inner(user_id, business_name, notification_email, notification_whatsapp)')
      .eq('id', callId)
      .single();

    if (callError || !call) {
      return new Response(
        JSON.stringify({ error: 'Call not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (call.businesses.user_id !== user.id) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    let summary = '';
    let transcript = '';

    if (call.conversation && call.conversation.length > 0) {
      transcript = call.conversation
        .map((msg: any) => `${msg.role === 'user' ? 'Caller' : 'AI'}: ${msg.content}`)
        .join('\n');

      if (openaiApiKey) {
        const summaryPrompt = `Summarize this phone conversation in 2-3 sentences. Focus on the caller's needs and any action items:\n\n${transcript}`;

        const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${openaiApiKey}`,
          },
          body: JSON.stringify({
            model: 'gpt-4',
            messages: [
              { role: 'system', content: 'You are a professional assistant that creates concise call summaries.' },
              { role: 'user', content: summaryPrompt },
            ],
            temperature: 0.3,
            max_tokens: 150,
          }),
        });

        const aiResponse = await openaiResponse.json();
        summary = aiResponse.choices?.[0]?.message?.content || 
          'Call completed. Customer inquired about services and requested callback.';
      } else {
        summary = `Call with ${call.caller_name || 'customer'}. Total ${call.conversation.length} messages exchanged.`;
      }
    } else {
      summary = 'Call completed without conversation data.';
      transcript = 'No transcript available.';
    }

    await supabaseAdmin
      .from('calls')
      .update({
        summary,
        transcript,
        status: 'completed',
        duration_seconds: call.duration_seconds || 60,
      })
      .eq('id', callId);

    if (call.businesses.notification_email) {
      console.log(`Would send email to: ${call.businesses.notification_email}`);
      console.log(`Subject: New Call Summary - ${call.businesses.business_name}`);
      console.log(`Body: ${summary}`);
    }

    if (call.businesses.notification_whatsapp) {
      console.log(`Would send WhatsApp to: ${call.businesses.notification_whatsapp}`);
      console.log(`Message: ${summary}`);
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        summary,
        transcript: transcript.substring(0, 500),
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error generating summary:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});