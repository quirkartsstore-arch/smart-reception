import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { Phone, Mic, MicOff, Volume2, CheckCircle, X } from 'lucide-react';

type DemoCallSimulatorProps = {
  businessId: string;
  businessName: string;
  voiceType: 'male' | 'female';
  aiTone: string;
  faqs: any[];
  customGreeting?: string;
  onCallComplete: () => void;
};

type Message = {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
};

export default function DemoCallSimulator({
  businessId,
  businessName,
  voiceType,
  aiTone,
  faqs,
  customGreeting,
  onCallComplete,
}: DemoCallSimulatorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isCallActive, setIsCallActive] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isAISpeaking, setIsAISpeaking] = useState(false);
  const [callId, setCallId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      synthRef.current = window.speechSynthesis;
    }
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const speak = (text: string) => {
    if (!synthRef.current) return;

    synthRef.current.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const voices = synthRef.current.getVoices();

    const preferredVoice = voices.find(voice =>
      voiceType === 'male'
        ? voice.name.includes('Male') || voice.name.includes('David') || voice.name.includes('Matthew')
        : voice.name.includes('Female') || voice.name.includes('Samantha') || voice.name.includes('Victoria')
    );

    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    setIsAISpeaking(true);
    utterance.onend = () => setIsAISpeaking(false);

    synthRef.current.speak(utterance);
  };

  const startCall = async () => {
    try {
      const { data: call, error } = await supabase
        .from('calls')
        .insert({
          business_id: businessId,
          caller_phone: '+1-DEMO-CALL',
          caller_name: 'Demo User',
          status: 'in_progress',
          voice_type_used: voiceType,
          ai_tone_used: aiTone,
          conversation: [],
        })
        .select()
        .single();

      if (error) throw error;

      setCallId(call.id);
      setIsCallActive(true);

      const greeting = customGreeting ||
        `Hello! Thank you for calling ${businessName}. How may I help you today?`;

      const greetingMessage: Message = {
        role: 'assistant',
        content: greeting,
        timestamp: new Date().toISOString(),
      };

      setMessages([greetingMessage]);
      speak(greeting);

      await supabase.from('call_messages').insert({
        call_id: call.id,
        role: 'assistant',
        content: greeting,
      });
    } catch (error) {
      console.error('Error starting call:', error);
      alert('Failed to start demo call');
    }
  };

  const endCall = async () => {
    if (synthRef.current) {
      synthRef.current.cancel();
    }

    if (callId) {
      try {
        const conversation = messages.map(msg => ({
          role: msg.role,
          content: msg.content,
          timestamp: msg.timestamp,
        }));

        const duration = Math.floor(Math.random() * 120) + 30;

        await supabase
          .from('calls')
          .update({
            status: 'completed',
            conversation,
            duration_seconds: duration,
          })
          .eq('id', callId);

        const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-call-summary`;
        const { data: { session } } = await supabase.auth.getSession();

        if (session) {
          await fetch(apiUrl, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${session.access_token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ callId }),
          });
        }

        onCallComplete();
      } catch (error) {
        console.error('Error ending call:', error);
      }
    }

    setIsCallActive(false);
    setMessages([]);
    setCallId(null);
    setIsOpen(false);
  };

  const sendMessage = async () => {
    if (!userInput.trim() || !callId) return;

    const userMessage: Message = {
      role: 'user',
      content: userInput,
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMessage]);

    await supabase.from('call_messages').insert({
      call_id: callId,
      role: 'user',
      content: userInput,
    });

    setUserInput('');

    const response = await generateAIResponse(userInput);

    const assistantMessage: Message = {
      role: 'assistant',
      content: response,
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [...prev, assistantMessage]);
    speak(response);

    await supabase.from('call_messages').insert({
      call_id: callId,
      role: 'assistant',
      content: response,
    });
  };

  const generateAIResponse = async (userMessage: string): Promise<string> => {
    const lowerMessage = userMessage.toLowerCase();

    if (lowerMessage.includes('hour') || lowerMessage.includes('open')) {
      return `Thank you for asking about our hours. We're open Monday through Friday, 9 AM to 5 PM. Is there anything else I can help you with?`;
    }

    if (lowerMessage.includes('price') || lowerMessage.includes('cost') || lowerMessage.includes('how much')) {
      return `I'd be happy to help with pricing information. Our rates vary depending on your specific needs. Would you like me to have someone call you back with detailed pricing?`;
    }

    if (lowerMessage.includes('appointment') || lowerMessage.includes('schedule') || lowerMessage.includes('book')) {
      return `I can help you schedule an appointment. What day works best for you? We have availability throughout the week.`;
    }

    if (lowerMessage.includes('location') || lowerMessage.includes('address') || lowerMessage.includes('where')) {
      return `We're located in the downtown area. Would you like me to send you our exact address and directions?`;
    }

    if (lowerMessage.includes('thank') || lowerMessage.includes('bye') || lowerMessage.includes('goodbye')) {
      return `You're welcome! Thank you for calling ${businessName}. Have a great day!`;
    }

    for (const faq of faqs) {
      const questionWords = faq.question.toLowerCase().split(' ').filter((w: string) => w.length > 3);
      const matchCount = questionWords.filter((word: string) => lowerMessage.includes(word)).length;

      if (matchCount >= 2) {
        return faq.answer;
      }
    }

    const toneResponses = {
      professional: `Thank you for your question. I'll make sure someone from our team follows up with you about that. Could you provide your contact information?`,
      friendly: `That's a great question! Let me take down your details so someone can give you a call back with all the information you need.`,
      relaxed: `Good question! I'll have someone reach out to you about that. What's the best number to call you back at?`,
    };

    return toneResponses[aiTone as keyof typeof toneResponses] || toneResponses.professional;
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition"
      >
        <Phone className="w-5 h-5" />
        Demo Mode
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-bold text-gray-900">AI Demo Call</h3>
                <p className="text-sm text-gray-600">{businessName}</p>
              </div>
              <button
                onClick={() => {
                  if (isCallActive) {
                    endCall();
                  } else {
                    setIsOpen(false);
                  }
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50">
              {!isCallActive ? (
                <div className="text-center py-12">
                  <div className="bg-blue-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Phone className="w-10 h-10 text-blue-600" />
                  </div>
                  <h4 className="text-xl font-bold text-gray-900 mb-2">Test Your AI Receptionist</h4>
                  <p className="text-gray-600 mb-6">
                    Experience how your AI will interact with real callers
                  </p>
                  <button
                    onClick={startCall}
                    className="bg-green-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-green-700 transition inline-flex items-center gap-2"
                  >
                    <Phone className="w-5 h-5" />
                    Start Demo Call
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-center gap-3 py-4">
                    <div className={`w-3 h-3 rounded-full ${isAISpeaking ? 'bg-green-500 animate-pulse' : 'bg-gray-300'}`} />
                    <span className="text-sm text-gray-600">
                      {isAISpeaking ? 'AI is speaking...' : 'Your turn to speak'}
                    </span>
                  </div>

                  {messages.map((message, index) => (
                    <div
                      key={index}
                      className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[75%] rounded-lg p-4 ${
                          message.role === 'user'
                            ? 'bg-blue-600 text-white'
                            : 'bg-white border border-gray-200 text-gray-900'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          {message.role === 'assistant' && (
                            <Volume2 className="w-4 h-4 flex-shrink-0 mt-1" />
                          )}
                          <p className="text-sm leading-relaxed">{message.content}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>

            {isCallActive && (
              <div className="p-6 border-t border-gray-200 bg-white">
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                    placeholder="Type your message..."
                    className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    disabled={isAISpeaking}
                  />
                  <button
                    onClick={sendMessage}
                    disabled={!userInput.trim() || isAISpeaking}
                    className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Send
                  </button>
                  <button
                    onClick={endCall}
                    className="bg-red-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-red-700 transition flex items-center gap-2"
                  >
                    <Phone className="w-5 h-5" />
                    End Call
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
