import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  role: 'user' | 'admin';
  created_at: string;
  updated_at: string;
};

export type Business = {
  id: string;
  user_id: string;
  business_name: string;
  phone_number: string | null;
  voice_type: 'male' | 'female';
  ai_tone: string;
  voice_provider: string;
  custom_greeting: string | null;
  demo_mode: boolean;
  twilio_phone_number: string | null;
  faqs: FAQ[];
  notification_email: string | null;
  notification_whatsapp: string | null;
  created_at: string;
  updated_at: string;
};

export type FAQ = {
  question: string;
  answer: string;
};

export type Subscription = {
  id: string;
  user_id: string;
  plan_type: 'starter' | 'pro' | 'business';
  status: 'active' | 'cancelled' | 'past_due';
  call_limit: number;
  current_period_start: string;
  current_period_end: string;
  external_subscription_id: string | null;
  created_at: string;
  updated_at: string;
};

export type Call = {
  id: string;
  business_id: string;
  caller_phone: string | null;
  caller_name: string | null;
  duration_seconds: number;
  summary: string | null;
  transcript: string | null;
  status: 'completed' | 'missed' | 'failed' | 'in_progress';
  twilio_call_sid: string | null;
  conversation: any[];
  ai_tone_used: string | null;
  voice_type_used: string | null;
  recording_url: string | null;
  created_at: string;
};

export type CallMessage = {
  id: string;
  call_id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  created_at: string;
};
