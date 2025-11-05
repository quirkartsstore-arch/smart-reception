import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Phone, CheckCircle } from 'lucide-react';

type CallSimulatorProps = {
  businessId: string;
  onCallComplete: () => void;
};

export default function CallSimulator({ businessId, onCallComplete }: CallSimulatorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [callerName, setCallerName] = useState('');
  const [callerPhone, setCallerPhone] = useState('');
  const [duration, setDuration] = useState('60');
  const [summary, setSummary] = useState('');
  const [simulating, setSimulating] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSimulate = async () => {
    if (!callerName || !callerPhone) return;

    setSimulating(true);
    setSuccess(false);

    try {
      const { error } = await supabase.from('calls').insert({
        business_id: businessId,
        caller_name: callerName,
        caller_phone: callerPhone,
        duration_seconds: parseInt(duration) || 60,
        summary: summary || `Call from ${callerName} regarding general inquiry. Customer requested callback.`,
        transcript: `[AI Receptionist]: Hello, thank you for calling. How may I help you today?\n[${callerName}]: Hi, I'd like to inquire about your services.\n[AI Receptionist]: I'd be happy to help. Let me take down your information and have someone get back to you.`,
        status: 'completed',
        twilio_call_sid: `sim_${Date.now()}`,
      });

      if (error) throw error;

      setSuccess(true);
      setTimeout(() => {
        setIsOpen(false);
        setCallerName('');
        setCallerPhone('');
        setDuration('60');
        setSummary('');
        setSuccess(false);
        onCallComplete();
      }, 2000);
    } catch (error) {
      console.error('Error simulating call:', error);
    } finally {
      setSimulating(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-green-700 transition"
      >
        <Phone className="w-5 h-5" />
        Simulate Call
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Simulate Incoming Call</h3>

            {success ? (
              <div className="text-center py-8">
                <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
                <p className="text-green-600 font-semibold">Call simulated successfully!</p>
              </div>
            ) : (
              <>
                <p className="text-gray-600 mb-6">
                  Create a test call to see how your AI receptionist works
                </p>

                <div className="space-y-4 mb-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Caller Name *
                    </label>
                    <input
                      type="text"
                      value={callerName}
                      onChange={(e) => setCallerName(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="John Smith"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Caller Phone *
                    </label>
                    <input
                      type="tel"
                      value={callerPhone}
                      onChange={(e) => setCallerPhone(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="+1 (555) 123-4567"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Duration (seconds)
                    </label>
                    <input
                      type="number"
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="60"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Summary (optional)
                    </label>
                    <textarea
                      value={summary}
                      onChange={(e) => setSummary(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Brief summary of the call..."
                      rows={3}
                    />
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setIsOpen(false)}
                    className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg font-semibold hover:bg-gray-300 transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSimulate}
                    disabled={simulating || !callerName || !callerPhone}
                    className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {simulating ? 'Simulating...' : 'Simulate Call'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
