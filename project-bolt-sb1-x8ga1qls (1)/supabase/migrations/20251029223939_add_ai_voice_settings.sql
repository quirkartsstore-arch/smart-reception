/*
  # Add AI Voice Settings and Enhanced Call Features

  ## Overview
  Adds AI voice capabilities, conversation management, and enhanced call features
  to support Twilio integration and OpenAI voice processing.

  ## Changes to Existing Tables

  ### 1. `businesses` table updates
  - Add `ai_tone` (text) - 'professional', 'friendly', or 'relaxed'
  - Add `voice_provider` (text) - 'openai' or 'elevenlabs'
  - Add `custom_greeting` (text) - Custom greeting message
  - Add `demo_mode` (boolean) - Enable demo mode for testing
  - Add `twilio_phone_number` (text) - Assigned Twilio phone number

  ### 2. `calls` table updates
  - Add `conversation` (jsonb) - Full conversation history
  - Add `ai_tone_used` (text) - Tone used during the call
  - Add `voice_type_used` (text) - Voice type used during the call
  - Add `recording_url` (text) - Twilio recording URL if available

  ## New Tables

  ### 3. `call_messages`
  Stores individual messages within a call conversation
  - `id` (uuid, primary key)
  - `call_id` (uuid, references calls)
  - `role` (text) - 'user' or 'assistant'
  - `content` (text) - Message content
  - `timestamp` (timestamptz)
  - `created_at` (timestamptz)

  ## Security
  - RLS enabled on call_messages table
  - Users can view messages for their business calls only
  - Admins can view all call messages

  ## Important Notes
  - Demo mode allows testing without Twilio configuration
  - Conversation history enables context-aware AI responses
  - Voice settings are stored per business for customization
*/

-- Add new columns to businesses table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'businesses' AND column_name = 'ai_tone'
  ) THEN
    ALTER TABLE businesses ADD COLUMN ai_tone text DEFAULT 'professional';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'businesses' AND column_name = 'voice_provider'
  ) THEN
    ALTER TABLE businesses ADD COLUMN voice_provider text DEFAULT 'openai';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'businesses' AND column_name = 'custom_greeting'
  ) THEN
    ALTER TABLE businesses ADD COLUMN custom_greeting text DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'businesses' AND column_name = 'demo_mode'
  ) THEN
    ALTER TABLE businesses ADD COLUMN demo_mode boolean DEFAULT true;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'businesses' AND column_name = 'twilio_phone_number'
  ) THEN
    ALTER TABLE businesses ADD COLUMN twilio_phone_number text;
  END IF;
END $$;

-- Add new columns to calls table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'calls' AND column_name = 'conversation'
  ) THEN
    ALTER TABLE calls ADD COLUMN conversation jsonb DEFAULT '[]'::jsonb;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'calls' AND column_name = 'ai_tone_used'
  ) THEN
    ALTER TABLE calls ADD COLUMN ai_tone_used text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'calls' AND column_name = 'voice_type_used'
  ) THEN
    ALTER TABLE calls ADD COLUMN voice_type_used text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'calls' AND column_name = 'recording_url'
  ) THEN
    ALTER TABLE calls ADD COLUMN recording_url text;
  END IF;
END $$;

-- Create call_messages table
CREATE TABLE IF NOT EXISTS call_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  call_id uuid REFERENCES calls(id) ON DELETE CASCADE NOT NULL,
  role text NOT NULL,
  content text NOT NULL,
  timestamp timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_call_messages_call_id ON call_messages(call_id);
CREATE INDEX IF NOT EXISTS idx_call_messages_timestamp ON call_messages(timestamp);

-- Enable Row Level Security
ALTER TABLE call_messages ENABLE ROW LEVEL SECURITY;

-- Call messages policies
CREATE POLICY "Users can view messages for own business calls"
  ON call_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM calls
      JOIN businesses ON businesses.id = calls.business_id
      WHERE calls.id = call_messages.call_id
      AND businesses.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert messages for own business calls"
  ON call_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM calls
      JOIN businesses ON businesses.id = calls.business_id
      WHERE calls.id = call_messages.call_id
      AND businesses.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all call messages"
  ON call_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );