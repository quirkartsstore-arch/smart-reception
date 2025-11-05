/*
  # SmartReception.ai Database Schema

  ## Overview
  Complete database schema for SmartReception.ai SaaS platform - an AI receptionist service
  for real estate agents, clinics, and small businesses.

  ## New Tables

  ### 1. `profiles`
  Extends auth.users with additional user profile information
  - `id` (uuid, primary key, references auth.users)
  - `email` (text)
  - `full_name` (text)
  - `role` (text) - 'user' or 'admin'
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 2. `businesses`
  Stores business configuration for each user
  - `id` (uuid, primary key)
  - `user_id` (uuid, references profiles)
  - `business_name` (text)
  - `phone_number` (text)
  - `voice_type` (text) - 'male' or 'female'
  - `faqs` (jsonb) - array of FAQ objects
  - `notification_email` (text)
  - `notification_whatsapp` (text)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 3. `subscriptions`
  Manages user subscription plans and billing
  - `id` (uuid, primary key)
  - `user_id` (uuid, references profiles)
  - `plan_type` (text) - 'starter', 'pro', 'business'
  - `status` (text) - 'active', 'cancelled', 'past_due'
  - `call_limit` (integer) - monthly call limit
  - `current_period_start` (timestamptz)
  - `current_period_end` (timestamptz)
  - `external_subscription_id` (text) - LemonSqueezy/Paddle ID
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 4. `calls`
  Records all AI receptionist calls
  - `id` (uuid, primary key)
  - `business_id` (uuid, references businesses)
  - `caller_phone` (text)
  - `caller_name` (text)
  - `duration_seconds` (integer)
  - `summary` (text)
  - `transcript` (text)
  - `status` (text) - 'completed', 'missed', 'failed'
  - `twilio_call_sid` (text)
  - `created_at` (timestamptz)

  ## Security

  ### Row Level Security (RLS)
  All tables have RLS enabled with restrictive policies:

  1. **profiles**: Users can read/update their own profile; admins can read all
  2. **businesses**: Users can manage their own businesses
  3. **subscriptions**: Users can view their own subscriptions
  4. **calls**: Users can view calls for their businesses; admins can view all

  ### Important Notes
  - All policies verify authentication status
  - Ownership is strictly enforced via user_id checks
  - Admin role provides read access to monitoring data
  - No public access to any tables
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  role text NOT NULL DEFAULT 'user',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create businesses table
CREATE TABLE IF NOT EXISTS businesses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  business_name text NOT NULL,
  phone_number text,
  voice_type text DEFAULT 'female',
  faqs jsonb DEFAULT '[]'::jsonb,
  notification_email text,
  notification_whatsapp text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create subscriptions table
CREATE TABLE IF NOT EXISTS subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  plan_type text NOT NULL DEFAULT 'starter',
  status text NOT NULL DEFAULT 'active',
  call_limit integer NOT NULL DEFAULT 100,
  current_period_start timestamptz DEFAULT now(),
  current_period_end timestamptz DEFAULT (now() + interval '1 month'),
  external_subscription_id text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create calls table
CREATE TABLE IF NOT EXISTS calls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid REFERENCES businesses(id) ON DELETE CASCADE NOT NULL,
  caller_phone text,
  caller_name text,
  duration_seconds integer DEFAULT 0,
  summary text,
  transcript text,
  status text NOT NULL DEFAULT 'completed',
  twilio_call_sid text,
  created_at timestamptz DEFAULT now()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_businesses_user_id ON businesses(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_calls_business_id ON calls(business_id);
CREATE INDEX IF NOT EXISTS idx_calls_created_at ON calls(created_at DESC);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE calls ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Businesses policies
CREATE POLICY "Users can view own businesses"
  ON businesses FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own businesses"
  ON businesses FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own businesses"
  ON businesses FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own businesses"
  ON businesses FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Admins can view all businesses"
  ON businesses FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Subscriptions policies
CREATE POLICY "Users can view own subscriptions"
  ON subscriptions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own subscriptions"
  ON subscriptions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own subscriptions"
  ON subscriptions FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins can view all subscriptions"
  ON subscriptions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Calls policies
CREATE POLICY "Users can view calls for own businesses"
  ON calls FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM businesses
      WHERE businesses.id = calls.business_id
      AND businesses.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert calls for own businesses"
  ON calls FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM businesses
      WHERE businesses.id = calls.business_id
      AND businesses.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all calls"
  ON calls FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_businesses_updated_at
  BEFORE UPDATE ON businesses
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subscriptions_updated_at
  BEFORE UPDATE ON subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();