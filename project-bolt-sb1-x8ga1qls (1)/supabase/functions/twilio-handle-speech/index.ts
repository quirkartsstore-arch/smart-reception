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
    const url = new URL(req.url);
    const callId = url.searchParams.get('callId');
    const businessId = url.searchParams.get('businessId');

    const formData = await req.formData();
    const speechResult = formData.get('SpeechResult') as string;
    const callSid = formData.get('CallSid') as string;

    if (!speechResult) {
      const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice">I didn't catch that. Let me transfer you to someone who can help.</Say>
  <Hangup/>
</Response>`;
      return new Response(twiml, {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'text/xml' },
      });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { data: business } = await supabase
      .from('businesses')
      .select('*')
      .eq('id', businessId)
      .single();

    const { data: call } = await supabase
      .from('calls')
      .select('*')
      .eq('id', callId)
      .single();

    if (!business || !call) {
      const errorTwiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice">An error occurred. Goodbye.</Say>
  <Hangup/>
</Response>`;
      return new Response(errorTwiml, {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'text/xml' },
      });
    }

    const conversation = call.conversation || [];
    conversation.push({
      role: 'user',
      content: speechResult,
      timestamp: new Date().toISOString(),
    });

    await supabase
      .from('call_messages')
      .insert({
        call_id: callId,
        role: 'user',
        content: speechResult,
      });

    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openaiApiKey) {
      console.error('OpenAI API key not configured');
      const fallbackResponse = generateFallbackResponse(speechResult, business);
      conversation.push({
        role: 'assistant',
        content: fallbackResponse,
        timestamp: new Date().toISOString(),
      });

      await supabase
        .from('calls')
        .update({ conversation })
        .eq('id', callId);

      await supabase
        .from('call_messages')
        .insert({
          call_id: callId,
          role: 'assistant',
          content: fallbackResponse,
        });

      const voiceGender = business.voice_type === 'male' ? 'Matthew' : 'Joanna';
      const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Gather
    input="speech"
    action="${Deno.env.get('SUPABASE_URL')?.replace('.supabase.co', '.supabase.co/functions/v1')}/twilio-handle-speech?callId=${callId}&businessId=${businessId}"
    speechTimeout="auto"
    language="en-US"
  >
    <Say voice="Polly.${voiceGender}">${fallbackResponse}</Say>
  </Gather>
  <Say voice="Polly.${voiceGender}">Thank you for calling. Goodbye!</Say>
  <Hangup/>
</Response>`;

      return new Response(twiml, {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'text/xml' },
      });
    }

    const systemPrompt = buildSystemPrompt(business);
    const messages = [
      { role: 'system', content: systemPrompt },
      ...conversation.map((msg: any) => ({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.content,
      })),
    ];

    const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${openaiApiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4',
        messages,
        temperature: business.ai_tone === 'relaxed' ? 0.8 : business.ai_tone === 'friendly' ? 0.7 : 0.5,
        max_tokens: 150,
      }),
    });

    const aiResponse = await openaiResponse.json();
    const assistantMessage = aiResponse.choices?.[0]?.message?.content || 
      'I apologize, but I am having trouble processing your request. Please try again.';

    conversation.push({
      role: 'assistant',
      content: assistantMessage,
      timestamp: new Date().toISOString(),
    });

    await supabase
      .from('calls')
      .update({ conversation })
      .eq('id', callId);

    await supabase
      .from('call_messages')
      .insert({
        call_id: callId,
        role: 'assistant',
        content: assistantMessage,
      });

    const shouldEndCall = assistantMessage.toLowerCase().includes('goodbye') || 
      assistantMessage.toLowerCase().includes('thank you for calling') ||
      conversation.length > 20;

    const voiceGender = business.voice_type === 'male' ? 'Matthew' : 'Joanna';
    const baseUrl = Deno.env.get('SUPABASE_URL')?.replace('.supabase.co', '.supabase.co/functions/v1');

    const twiml = shouldEndCall
      ? `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.${voiceGender}">${assistantMessage}</Say>
  <Hangup/>
</Response>`
      : `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Gather
    input="speech"
    action="${baseUrl}/twilio-handle-speech?callId=${callId}&businessId=${businessId}"
    speechTimeout="auto"
    language="en-US"
  >
    <Say voice="Polly.${voiceGender}">${assistantMessage}</Say>
  </Gather>
  <Say voice="Polly.${voiceGender}">Thank you for calling. Goodbye!</Say>
  <Hangup/>
</Response>`;

    return new Response(twiml, {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'text/xml' },
    });
  } catch (error) {
    console.error('Error in speech handler:', error);
    const errorTwiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice">An error occurred. Please call back later. Goodbye.</Say>
  <Hangup/>
</Response>`;
    return new Response(errorTwiml, {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'text/xml' },
    });
  }
});

function buildSystemPrompt(business: any): string {
  const tone = business.ai_tone === 'professional' 
    ? 'professional and courteous'
    : business.ai_tone === 'friendly'
    ? 'warm and friendly'
    : 'casual and relaxed';

  let prompt = `You are an AI receptionist for ${business.business_name}. `;
  prompt += `You should be ${tone} in your responses. `;
  prompt += `Keep responses brief and conversational (2-3 sentences max). `;
  prompt += `Your goal is to help callers, answer questions, and collect their information if needed.\n\n`;

  if (business.faqs && business.faqs.length > 0) {
    prompt += `Here are some frequently asked questions and answers:\n`;
    business.faqs.forEach((faq: any) => {
      prompt += `Q: ${faq.question}\nA: ${faq.answer}\n\n`;
    });
  }

  prompt += `If the caller wants to leave a message or schedule something, acknowledge it and let them know someone will follow up.`;

  return prompt;
}

function generateFallbackResponse(userMessage: string, business: any): string {
  const lowerMessage = userMessage.toLowerCase();

  if (lowerMessage.includes('hour') || lowerMessage.includes('open')) {
    return `Thank you for asking about our hours. Someone from ${business.business_name} will call you back with that information. May I have your name and phone number?`;
  }

  if (lowerMessage.includes('price') || lowerMessage.includes('cost')) {
    return `I'd be happy to help with pricing information. Let me take your contact details and someone will get back to you with specific pricing.`;
  }

  if (lowerMessage.includes('appointment') || lowerMessage.includes('schedule')) {
    return `I can help you schedule an appointment. Please provide your name and phone number, and we'll call you back to confirm a time.`;
  }

  if (business.faqs && business.faqs.length > 0) {
    for (const faq of business.faqs) {
      if (lowerMessage.includes(faq.question.toLowerCase().substring(0, 15))) {
        return faq.answer;
      }
    }
  }

  return `Thank you for calling ${business.business_name}. I'll make sure someone gets back to you about your inquiry. Could you please provide your name and phone number?`;
}