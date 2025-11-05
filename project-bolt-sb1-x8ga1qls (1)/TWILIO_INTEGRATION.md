# SmartReception.ai - Twilio Voice Integration Guide

## Overview

SmartReception.ai now includes full Twilio voice call integration with AI-powered responses, real-time streaming, and comprehensive call analytics. This document explains the complete implementation.

## Architecture

### Components Deployed

1. **twilio-webhook** - Main entry point for incoming calls
   - Receives calls from Twilio
   - Looks up business configuration
   - Creates call records in database
   - Returns TwiML response

2. **twilio-voice-stream** - Streaming handler for voice data
   - Manages call state
   - Stores call messages
   - Handles call completion

3. **voice-ai-handler** - AI processing engine
   - Processes caller speech/messages
   - Sends to OpenAI GPT-4 for responses
   - Generates text-to-speech audio
   - Maintains conversation history

4. **generate-call-summary** - Post-call processing
   - Generates call summaries with GPT-4
   - Stores transcripts
   - Prepares notifications

## Database Schema

### Enhanced Tables

**businesses**
- `ai_tone` - 'professional', 'friendly', or 'relaxed'
- `voice_provider` - 'openai' or 'elevenlabs'
- `custom_greeting` - Custom greeting message
- `demo_mode` - Enable demo mode for testing (default: true)
- `twilio_phone_number` - Assigned Twilio phone number

**calls**
- `conversation` - Full conversation history (jsonb)
- `ai_tone_used` - Tone used during call
- `voice_type_used` - Voice type used
- `recording_url` - Twilio recording URL if available
- Status includes 'in_progress'

**call_messages** (new table)
- Stores individual conversation messages
- Enables conversation history and context

## Setup Instructions

### Step 1: Create Twilio Account
1. Visit [twilio.com/try-twilio](https://www.twilio.com/try-twilio)
2. Sign up for free account ($15 trial credit)
3. Verify phone number

### Step 2: Get Twilio Phone Number
1. In Twilio Console → Phone Numbers → Buy a Number
2. Select country and choose number with Voice capability
3. Complete purchase
4. Save number in format: +1234567890

### Step 3: Configure Webhook
1. Go to Phone Numbers → Manage → Active Numbers
2. Click your phone number
3. Scroll to "Voice Configuration"
4. Under "A CALL COMES IN", select "Webhook"
5. Paste webhook URL: `{SUPABASE_URL}/functions/v1/twilio-webhook`
6. Set method to "POST"
7. Click "Save"

### Step 4: Configure in SmartReception.ai
1. Go to Dashboard → Settings (gear icon)
2. Disable "Demo Mode"
3. Paste Twilio phone number
4. Configure AI tone (professional/friendly/relaxed)
5. Choose voice (male/female)
6. Add business FAQs
7. Click "Update Business"

## Features

### Real-Time Voice Calls
- Incoming calls answered with AI greeting
- Natural speech recognition via Twilio
- Context-aware responses using GPT-4
- Real-time text-to-speech playback

### Customization
- **AI Personality**: Choose between professional, friendly, or relaxed tones
- **Voice Selection**: Male or female voices via OpenAI TTS
- **Custom Greeting**: Personalize initial message
- **FAQ Training**: Teach AI your business FAQs
- **Notification Channels**: Email and WhatsApp summaries

### Call Analytics
- Real-time call tracking
- Daily/monthly call statistics
- Call duration tracking
- Status monitoring (completed/missed/failed)
- Full conversation transcripts
- AI-generated summaries

### Dashboard Features
- Live call counter (Today/This Month/Total)
- Call details modal with full transcript
- Conversation history display
- Voice and tone settings visible
- Call export functionality
- Twilio integration guide

## API Endpoints

### twilio-webhook (POST)
**Entry point for all incoming calls**
- Parameters: Form data from Twilio (From, To, CallSid)
- Returns: TwiML response with greeting

### voice-ai-handler (POST)
**Process caller messages and generate responses**
- Parameters:
  - `userMessage`: Caller's message/speech
  - `callContext`: Business and call configuration
  - `conversationHistory`: Previous messages
- Returns: AI response + audio URL

### generate-call-summary (POST)
**Generate summary after call completion**
- Parameters: `callId`
- Returns: Summary and transcript

### twilio-voice-stream (POST)
**Handle stream events**
- Endpoints:
  - `/stream-start`: Initialize call
  - `/stream-event`: Log messages
  - `/stream-end`: Finalize call

## Configuration

### Environment Variables (Auto-configured)
- `TWILIO_ACCOUNT_SID` - Twilio account ID
- `TWILIO_AUTH_TOKEN` - Twilio auth token
- `OPENAI_API_KEY` - OpenAI API key for GPT-4 and TTS
- `SUPABASE_URL` - Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` - Service role key

### Business Settings
1. **AI Tone**: Affects response temperature (0.5-0.8)
2. **Voice Type**: Male (Onyx) or Female (Nova) via OpenAI TTS
3. **Demo Mode**: Test without Twilio configuration
4. **Custom Greeting**: Set initial message

## Call Flow

1. **Incoming Call**
   - Twilio receives call to configured number
   - Sends POST to webhook with call data
   - System looks up business configuration
   - Call record created in database

2. **Greeting**
   - Custom greeting or default message
   - Caller hears in configured voice
   - System waits for caller response

3. **Processing**
   - Caller speaks/sends message
   - Twilio converts to text (speech-to-text)
   - Message sent to GPT-4 with business context
   - AI generates response based on tone

4. **Response**
   - Text response converted to speech via OpenAI TTS
   - Audio streamed back to caller in chosen voice
   - Caller can continue conversation

5. **Call End**
   - Call ends after timeout or caller hangs up
   - Full conversation saved to database
   - Summary generated with GPT-4
   - Notification sent (if configured)

## Features in Detail

### Demo Mode
- Test AI responses without Twilio
- Browser-based text chat
- Text-to-speech playback
- Same FAQs and tone settings
- No phone required

### Business Setup UI
- 3-step setup wizard
- Voice and tone selection
- Custom greeting editor
- FAQ builder (add/remove/edit)
- Notification preferences
- Twilio setup guide with copy-to-clipboard

### Call Details Modal
- Full conversation transcript
- Call metadata (duration, status, etc.)
- Caller information
- AI tone and voice used
- Export functionality
- Real-time call updates

### Analytics Dashboard
- Calls today, this month, total
- Call status breakdown
- Duration tracking
- Caller information
- Summary preview
- Quick access to details

## Troubleshooting

### Webhook Not Connecting
- Verify webhook URL matches exactly
- Confirm method is set to "POST"
- Check business phone number saved in settings
- Test with demo mode first
- Check Twilio logs for errors

### No Audio in Calls
- Verify OpenAI API key has credits
- Check voice type is set (male/female)
- Ensure TTS is not disabled
- Monitor Twilio logs for errors

### AI Not Responding Properly
- Review FAQs for accuracy
- Check AI tone setting (professional/friendly/relaxed)
- Verify custom greeting set correctly
- Test with demo mode to debug

### Missing Call Records
- Ensure webhook is returning 200 status
- Check database RLS policies
- Verify user permissions on call table
- Check Supabase logs

## Production Considerations

### Scaling
- Edge functions scale automatically
- Database optimized with indexes
- Conversation history stored efficiently
- RLS policies ensure data isolation

### Security
- All data encrypted in transit (TLS)
- Row-level security on all tables
- No secrets in client code
- JWT-based authentication

### Cost Management
- Twilio: $0.013-0.02 per minute
- OpenAI: $0.30 per call average
- Supabase: Included in plan
- Monitor usage in Twilio console

## Future Enhancements

- [ ] Multi-language support
- [ ] Call recording storage
- [ ] Advanced analytics (sentiment, topic detection)
- [ ] Custom voice cloning
- [ ] Integration with CRM systems
- [ ] Voicemail-to-email transcription
- [ ] Real-time call coaching
- [ ] A/B testing different greetings

## Support Resources

- Twilio Docs: https://www.twilio.com/docs
- OpenAI API: https://platform.openai.com/docs
- Supabase Docs: https://supabase.com/docs
- SmartReception.ai Setup Guide: `/twilio-setup` page in app

## Summary

SmartReception.ai now provides enterprise-grade AI voice receptionist capabilities:
- ✅ Real-time voice call handling
- ✅ Context-aware AI responses (GPT-4)
- ✅ Natural voice synthesis (OpenAI TTS)
- ✅ Full call analytics and history
- ✅ Customizable AI personality
- ✅ Demo mode for testing
- ✅ Production-ready infrastructure
- ✅ Comprehensive documentation

The system is ready for deployment and can handle real business calls immediately after Twilio configuration.
