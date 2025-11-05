import { X, Download, Clock, User } from 'lucide-react';
import { Call } from '../lib/supabase';

type CallDetailsModalProps = {
  call: Call | null;
  onClose: () => void;
};

export default function CallDetailsModal({ call, onClose }: CallDetailsModalProps) {
  if (!call) return null;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
          <h3 className="text-2xl font-bold text-gray-900">Call Details</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-1">Caller</h4>
              <div className="flex items-center gap-2 text-gray-900">
                <User className="w-5 h-5 text-blue-600" />
                <span>{call.caller_name || call.caller_phone || 'Unknown'}</span>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-1">Duration</h4>
              <div className="flex items-center gap-2 text-gray-900">
                <Clock className="w-5 h-5 text-green-600" />
                <span>{formatDuration(call.duration_seconds)}</span>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-1">Date & Time</h4>
              <p className="text-gray-900 text-sm">{formatDate(call.created_at)}</p>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-1">Status</h4>
              <span className={`px-3 py-1 rounded-full text-xs font-semibold inline-block ${
                call.status === 'completed'
                  ? 'bg-green-100 text-green-700'
                  : call.status === 'in_progress'
                  ? 'bg-blue-100 text-blue-700'
                  : call.status === 'missed'
                  ? 'bg-yellow-100 text-yellow-700'
                  : 'bg-red-100 text-red-700'
              }`}>
                {call.status}
              </span>
            </div>
          </div>

          {call.summary && (
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-3">Summary</h4>
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <p className="text-gray-900 leading-relaxed">{call.summary}</p>
              </div>
            </div>
          )}

          {call.transcript && (
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-3">Transcript</h4>
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 max-h-64 overflow-y-auto">
                <p className="text-sm text-gray-700 whitespace-pre-wrap font-mono">{call.transcript}</p>
              </div>
            </div>
          )}

          {call.conversation && Array.isArray(call.conversation) && call.conversation.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-3">Conversation</h4>
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {call.conversation.map((msg: any, idx: number) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-lg ${
                      msg.role === 'user'
                        ? 'bg-blue-100 text-blue-900 ml-6'
                        : 'bg-gray-100 text-gray-900 mr-6'
                    }`}
                  >
                    <div className="text-xs font-semibold mb-1 opacity-70">
                      {msg.role === 'user' ? 'Caller' : 'AI Receptionist'}
                    </div>
                    <p className="text-sm">{msg.content}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-4 text-sm">
            {call.voice_type_used && (
              <div>
                <span className="text-gray-600">Voice Type: </span>
                <span className="font-medium text-gray-900 capitalize">{call.voice_type_used}</span>
              </div>
            )}
            {call.ai_tone_used && (
              <div>
                <span className="text-gray-600">AI Tone: </span>
                <span className="font-medium text-gray-900 capitalize">{call.ai_tone_used}</span>
              </div>
            )}
            {call.twilio_call_sid && (
              <div className="col-span-2">
                <span className="text-gray-600">Call ID: </span>
                <span className="font-mono text-xs text-gray-900">{call.twilio_call_sid}</span>
              </div>
            )}
          </div>
        </div>

        <div className="p-6 border-t border-gray-200 bg-gray-50 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 bg-gray-900 text-white py-2 rounded-lg font-semibold hover:bg-gray-800 transition"
          >
            Close
          </button>
          <button className="flex items-center gap-2 bg-white text-gray-900 border border-gray-300 py-2 px-4 rounded-lg font-semibold hover:bg-gray-50 transition">
            <Download className="w-4 h-4" />
            Export
          </button>
        </div>
      </div>
    </div>
  );
}
