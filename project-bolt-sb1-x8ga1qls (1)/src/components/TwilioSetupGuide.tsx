import { Phone, CheckCircle, Copy } from 'lucide-react';
import { useState } from 'react';

export default function TwilioSetupGuide() {
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  const webhookUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/twilio-incoming-call`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(webhookUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <button
        onClick={() => setShowGuide(true)}
        className="text-sm text-blue-600 hover:text-blue-700 font-medium underline"
      >
        How to setup Twilio?
      </button>

      {showGuide && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-blue-600 p-2 rounded-lg">
                    <Phone className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900">Twilio Setup Guide</h3>
                </div>
                <button
                  onClick={() => setShowGuide(false)}
                  className="text-gray-400 hover:text-gray-600 text-2xl"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-bold text-gray-900 mb-2">What you'll need:</h4>
                <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
                  <li>A Twilio account (sign up at twilio.com)</li>
                  <li>A Twilio phone number</li>
                  <li>OpenAI API key for AI responses</li>
                </ul>
              </div>

              <div className="space-y-4">
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">
                    1
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-gray-900 mb-2">Create a Twilio Account</h4>
                    <p className="text-gray-700 text-sm mb-2">
                      Visit <a href="https://www.twilio.com/try-twilio" target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">twilio.com/try-twilio</a> and sign up for a free account.
                    </p>
                    <p className="text-gray-700 text-sm">
                      You'll get $15 in free credit to test with.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">
                    2
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-gray-900 mb-2">Get a Phone Number</h4>
                    <p className="text-gray-700 text-sm mb-2">
                      In your Twilio Console, go to Phone Numbers → Manage → Buy a Number
                    </p>
                    <p className="text-gray-700 text-sm">
                      Choose a number with Voice capabilities and purchase it.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">
                    3
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-gray-900 mb-2">Configure Webhook</h4>
                    <p className="text-gray-700 text-sm mb-3">
                      Click on your phone number, then scroll to "Voice Configuration"
                    </p>
                    <div className="bg-gray-100 p-3 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-gray-600">Webhook URL:</span>
                        <button
                          onClick={copyToClipboard}
                          className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-xs font-medium"
                        >
                          <Copy className="w-4 h-4" />
                          {copied ? 'Copied!' : 'Copy'}
                        </button>
                      </div>
                      <code className="text-xs text-gray-800 break-all block">
                        {webhookUrl}
                      </code>
                    </div>
                    <p className="text-gray-700 text-sm mt-3">
                      Set "A CALL COMES IN" to use this webhook URL as HTTP POST
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">
                    4
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-gray-900 mb-2">Add Phone Number to Settings</h4>
                    <p className="text-gray-700 text-sm mb-2">
                      Copy your Twilio phone number (format: +1234567890)
                    </p>
                    <p className="text-gray-700 text-sm">
                      Paste it in the "Twilio Phone Number" field in your business settings above, then disable Demo Mode.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">
                    5
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-gray-900 mb-2">Environment Variables</h4>
                    <p className="text-gray-700 text-sm mb-2">
                      These are automatically configured in your Supabase project:
                    </p>
                    <ul className="list-disc list-inside space-y-1 text-sm text-gray-600 ml-2">
                      <li>TWILIO_ACCOUNT_SID</li>
                      <li>TWILIO_AUTH_TOKEN</li>
                      <li>OPENAI_API_KEY</li>
                    </ul>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-green-600 text-white rounded-full flex items-center justify-center">
                    <CheckCircle className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-gray-900 mb-2">Test Your Setup</h4>
                    <p className="text-gray-700 text-sm">
                      Call your Twilio number to test the AI receptionist. It should answer with your custom greeting and respond to your questions!
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
                <h4 className="font-bold text-gray-900 mb-2">💡 Pro Tips</h4>
                <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
                  <li>Test in Demo Mode first to perfect your FAQs and greeting</li>
                  <li>Make sure your OpenAI API key has credits available</li>
                  <li>Monitor your Twilio usage to avoid unexpected charges</li>
                  <li>Use professional/friendly tone based on your business type</li>
                </ul>
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 bg-gray-50">
              <button
                onClick={() => setShowGuide(false)}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition"
              >
                Got it, thanks!
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
