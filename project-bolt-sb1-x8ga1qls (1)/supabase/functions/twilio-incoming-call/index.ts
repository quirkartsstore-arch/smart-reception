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
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const formData = await req.formData();
    const from = formData.get('From') as string;
    const to = formData.get('To') as string;
    const callSid = formData.get('CallSid') as string;

    const { data: business, error: businessError } = await supabase
      .from('businesses')
      .select('*')
      .eq('twilio_phone_number', to)
      .maybeSingle();

    if (businessError || !business) {
      console.error('Business not found:', businessError);
      const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice">We're sorry, but this number is not configured. Please contact support.</Say>
  <Hangup/>
</Response>`;
      return new Response(twiml, {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'text/xml' },
      });
    }

    const { data: call, error: callError } = await supabase
      .from('calls')
      .insert({
        business_id: business.id,
        caller_phone: from,
        status: 'in_progress',
        twilio_call_sid: callSid,
        voice_type_used: business.voice_type,
        ai_tone_used: business.ai_tone,
        conversation: [],
      })
      .select()
      .single();

    if (callError) {
      console.error('Error creating call:', callError);
    }

    const greeting = business.custom_greeting || 
      `Hello! Thank you for calling ${business.business_name}. How may I help you today?`;

    const baseUrl = Deno.env.get('SUPABASE_URL')?.replace('.supabase.co', '.supabase.co/functions/v1');
    const voiceGender = business.voice_type === 'male' ? 'man' : 'woman';

    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Gather
    input="speech"
    action="${baseUrl}/twilio-handle-speech?callId=${call?.id || ''}&businessId=${business.id}"
    speechTimeout="auto"
    language="en-US"
  >
    <Say voice="Polly.${voiceGender === 'man' ? 'Matthew' : 'Joanna'}">${greeting}</Say>
  </Gather>
  <Say voice="Polly.${voiceGender === 'man' ? 'Matthew' : 'Joanna'}">I didn't hear anything. Please call back if you need assistance.</Say>
  <Hangup/>
</Response>`;

    return new Response(twiml, {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'text/xml' },
    });
  } catch (error) {
    console.error('Error in incoming call handler:', error);
    const errorTwiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice">An error occurred. Please try again later.</Say>
  <Hangup/>
</Response>`;
    return new Response(errorTwiml, {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'text/xml' },
    });
  }
});