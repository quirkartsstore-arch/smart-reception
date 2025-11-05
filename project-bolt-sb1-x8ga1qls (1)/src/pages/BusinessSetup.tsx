import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Business, FAQ } from '../lib/supabase';
import { Phone, Plus, Trash2, Save } from 'lucide-react';
import TwilioSetupGuide from '../components/TwilioSetupGuide';

export default function BusinessSetup() {
  const { user, signOut } = useAuth();
  const [businessName, setBusinessName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [voiceType, setVoiceType] = useState<'male' | 'female'>('female');
  const [aiTone, setAiTone] = useState('professional');
  const [customGreeting, setCustomGreeting] = useState('');
  const [demoMode, setDemoMode] = useState(true);
  const [twilioPhoneNumber, setTwilioPhoneNumber] = useState('');
  const [notificationEmail, setNotificationEmail] = useState('');
  const [notificationWhatsapp, setNotificationWhatsapp] = useState('');
  const [faqs, setFaqs] = useState<FAQ[]>([{ question: '', answer: '' }]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [existingBusiness, setExistingBusiness] = useState<Business | null>(null);

  useEffect(() => {
    loadBusiness();
  }, [user]);

  const loadBusiness = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('businesses')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setExistingBusiness(data);
        setBusinessName(data.business_name);
        setPhoneNumber(data.phone_number || '');
        setVoiceType(data.voice_type);
        setAiTone(data.ai_tone || 'professional');
        setCustomGreeting(data.custom_greeting || '');
        setDemoMode(data.demo_mode !== false);
        setTwilioPhoneNumber(data.twilio_phone_number || '');
        setNotificationEmail(data.notification_email || '');
        setNotificationWhatsapp(data.notification_whatsapp || '');
        setFaqs(data.faqs.length > 0 ? data.faqs : [{ question: '', answer: '' }]);
      }
    } catch (error) {
      console.error('Error loading business:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddFaq = () => {
    setFaqs([...faqs, { question: '', answer: '' }]);
  };

  const handleRemoveFaq = (index: number) => {
    setFaqs(faqs.filter((_, i) => i !== index));
  };

  const handleFaqChange = (index: number, field: 'question' | 'answer', value: string) => {
    const newFaqs = [...faqs];
    newFaqs[index][field] = value;
    setFaqs(newFaqs);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const validFaqs = faqs.filter(faq => faq.question.trim() && faq.answer.trim());

      const businessData = {
        user_id: user!.id,
        business_name: businessName,
        phone_number: phoneNumber,
        voice_type: voiceType,
        ai_tone: aiTone,
        custom_greeting: customGreeting,
        demo_mode: demoMode,
        twilio_phone_number: twilioPhoneNumber,
        notification_email: notificationEmail,
        notification_whatsapp: notificationWhatsapp,
        faqs: validFaqs,
      };

      if (existingBusiness) {
        const { error } = await supabase
          .from('businesses')
          .update(businessData)
          .eq('id', existingBusiness.id);

        if (error) throw error;
        setMessage('Business updated successfully!');
      } else {
        const { error } = await supabase
          .from('businesses')
          .insert(businessData);

        if (error) throw error;
        setMessage('Business created successfully!');
      }

      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 1500);
    } catch (error: any) {
      setMessage(error.message || 'Failed to save business');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Phone className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900">SmartReception.ai</span>
            </div>
            <div className="flex items-center gap-4">
              <a
                href="/dashboard"
                className="text-gray-700 hover:text-gray-900 font-medium transition"
              >
                Back to Dashboard
              </a>
              <button
                onClick={signOut}
                className="text-gray-700 hover:text-gray-900 transition"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-xl shadow-md p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {existingBusiness ? 'Update Business Settings' : 'Setup Your Business'}
          </h1>
          <p className="text-gray-600 mb-8">
            Configure your AI receptionist to match your business needs
          </p>

          {message && (
            <div className={`p-4 rounded-lg mb-6 ${
              message.includes('success') ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'
            }`}>
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-4">Basic Information</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Business Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Acme Real Estate"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="+1 (555) 123-4567"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Voice Type *
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => setVoiceType('female')}
                      className={`p-4 border-2 rounded-lg font-medium transition ${
                        voiceType === 'female'
                          ? 'border-blue-600 bg-blue-50 text-blue-600'
                          : 'border-gray-300 text-gray-700 hover:border-gray-400'
                      }`}
                    >
                      Female Voice
                    </button>
                    <button
                      type="button"
                      onClick={() => setVoiceType('male')}
                      className={`p-4 border-2 rounded-lg font-medium transition ${
                        voiceType === 'male'
                          ? 'border-blue-600 bg-blue-50 text-blue-600'
                          : 'border-gray-300 text-gray-700 hover:border-gray-400'
                      }`}
                    >
                      Male Voice
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    AI Tone *
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => setAiTone('professional')}
                      className={`p-3 border-2 rounded-lg font-medium transition text-sm ${
                        aiTone === 'professional'
                          ? 'border-blue-600 bg-blue-50 text-blue-600'
                          : 'border-gray-300 text-gray-700 hover:border-gray-400'
                      }`}
                    >
                      Professional
                    </button>
                    <button
                      type="button"
                      onClick={() => setAiTone('friendly')}
                      className={`p-3 border-2 rounded-lg font-medium transition text-sm ${
                        aiTone === 'friendly'
                          ? 'border-blue-600 bg-blue-50 text-blue-600'
                          : 'border-gray-300 text-gray-700 hover:border-gray-400'
                      }`}
                    >
                      Friendly
                    </button>
                    <button
                      type="button"
                      onClick={() => setAiTone('relaxed')}
                      className={`p-3 border-2 rounded-lg font-medium transition text-sm ${
                        aiTone === 'relaxed'
                          ? 'border-blue-600 bg-blue-50 text-blue-600'
                          : 'border-gray-300 text-gray-700 hover:border-gray-400'
                      }`}
                    >
                      Relaxed
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Custom Greeting
                  </label>
                  <textarea
                    value={customGreeting}
                    onChange={(e) => setCustomGreeting(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Hello! Thank you for calling..."
                    rows={3}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Leave empty to use default greeting
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-4">Twilio Integration</h2>
              <div className="space-y-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={demoMode}
                      onChange={(e) => setDemoMode(e.target.checked)}
                      className="w-5 h-5 text-blue-600 rounded"
                    />
                    <div>
                      <span className="font-medium text-gray-900">Demo Mode</span>
                      <p className="text-sm text-gray-600">
                        Enable to test AI without Twilio setup
                      </p>
                    </div>
                  </label>
                </div>

                {!demoMode && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-medium text-gray-700">
                        Twilio Phone Number
                      </label>
                      <TwilioSetupGuide />
                    </div>
                    <input
                      type="tel"
                      value={twilioPhoneNumber}
                      onChange={(e) => setTwilioPhoneNumber(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="+1 (555) 123-4567"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Your Twilio-assigned phone number for receiving calls
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-4">Notifications</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email for Summaries
                  </label>
                  <input
                    type="email"
                    value={notificationEmail}
                    onChange={(e) => setNotificationEmail(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="you@example.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    WhatsApp Number
                  </label>
                  <input
                    type="tel"
                    value={notificationWhatsapp}
                    onChange={(e) => setNotificationWhatsapp(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="+1 (555) 123-4567"
                  />
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">FAQs</h2>
                <button
                  type="button"
                  onClick={handleAddFaq}
                  className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium"
                >
                  <Plus className="w-5 h-5" />
                  Add FAQ
                </button>
              </div>

              <div className="space-y-4">
                {faqs.map((faq, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <span className="text-sm font-medium text-gray-700">FAQ {index + 1}</span>
                      {faqs.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveFaq(index)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                    <div className="space-y-3">
                      <input
                        type="text"
                        value={faq.question}
                        onChange={(e) => handleFaqChange(index, 'question', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Question"
                      />
                      <textarea
                        value={faq.answer}
                        onChange={(e) => handleFaqChange(index, 'answer', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Answer"
                        rows={3}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Save className="w-5 h-5" />
              {saving ? 'Saving...' : existingBusiness ? 'Update Business' : 'Complete Setup'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
