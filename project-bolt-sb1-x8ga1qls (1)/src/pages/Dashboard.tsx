import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Business, Call, Subscription } from '../lib/supabase';
import { Phone, LogOut, Settings, BarChart3, Users, TrendingUp } from 'lucide-react';
import CallSimulator from '../components/CallSimulator';
import DemoCallSimulator from '../components/DemoCallSimulator';

export default function Dashboard() {
  const { user, profile, signOut } = useAuth();
  const [business, setBusiness] = useState<Business | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [calls, setCalls] = useState<Call[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, [user]);

  const loadDashboardData = async () => {
    if (!user) return;

    try {
      const [businessRes, subscriptionRes, callsRes] = await Promise.all([
        supabase.from('businesses').select('*').eq('user_id', user.id).maybeSingle(),
        supabase.from('subscriptions').select('*').eq('user_id', user.id).maybeSingle(),
        supabase.from('calls').select('*, businesses!inner(user_id)').eq('businesses.user_id', user.id).order('created_at', { ascending: false }).limit(10),
      ]);

      if (businessRes.data) setBusiness(businessRes.data);
      if (subscriptionRes.data) setSubscription(subscriptionRes.data);
      if (callsRes.data) setCalls(callsRes.data);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTodayCalls = () => {
    const today = new Date().toDateString();
    return calls.filter(call => new Date(call.created_at).toDateString() === today).length;
  };

  const getTotalCalls = () => calls.length;

  const getCallsThisMonth = () => {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    return calls.filter(call => new Date(call.created_at) >= firstDay).length;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  if (profile?.role === 'admin') {
    window.location.href = '/admin';
    return null;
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
              <span className="text-gray-700">Welcome, {profile?.full_name}</span>
              {!business && (
                <a
                  href="/setup"
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition"
                >
                  Setup Business
                </a>
              )}
              {business && (
                <a
                  href="/setup"
                  className="text-gray-700 hover:text-gray-900 transition"
                >
                  <Settings className="w-6 h-6" />
                </a>
              )}
              <button
                onClick={signOut}
                className="text-gray-700 hover:text-gray-900 transition"
                title="Sign Out"
              >
                <LogOut className="w-6 h-6" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!business ? (
          <div className="bg-white rounded-xl shadow-md p-8 text-center">
            <div className="bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Settings className="w-8 h-8 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Complete Your Setup</h2>
            <p className="text-gray-600 mb-6">
              Set up your business profile to start receiving AI-powered calls
            </p>
            <a
              href="/setup"
              className="inline-block bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 transition"
            >
              Start Setup
            </a>
          </div>
        ) : (
          <>
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
              <p className="text-gray-600">{business.business_name}</p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 mb-8">
              <div className="bg-white rounded-xl shadow-md p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="bg-blue-100 p-3 rounded-lg">
                    <Phone className="w-6 h-6 text-blue-600" />
                  </div>
                  <span className="text-3xl font-bold text-gray-900">{getTodayCalls()}</span>
                </div>
                <h3 className="text-gray-600 font-medium">Calls Today</h3>
              </div>

              <div className="bg-white rounded-xl shadow-md p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="bg-green-100 p-3 rounded-lg">
                    <TrendingUp className="w-6 h-6 text-green-600" />
                  </div>
                  <span className="text-3xl font-bold text-gray-900">{getCallsThisMonth()}</span>
                </div>
                <h3 className="text-gray-600 font-medium">Calls This Month</h3>
              </div>

              <div className="bg-white rounded-xl shadow-md p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="bg-purple-100 p-3 rounded-lg">
                    <BarChart3 className="w-6 h-6 text-purple-600" />
                  </div>
                  <span className="text-3xl font-bold text-gray-900">{getTotalCalls()}</span>
                </div>
                <h3 className="text-gray-600 font-medium">Total Calls</h3>
              </div>
            </div>

            {subscription && (
              <div className="bg-white rounded-xl shadow-md p-6 mb-8">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Current Plan</h2>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-bold text-blue-600 capitalize mb-1">
                      {subscription.plan_type}
                    </p>
                    <p className="text-gray-600">
                      {getCallsThisMonth()} / {subscription.call_limit === 999999 ? '∞' : subscription.call_limit} calls this month
                    </p>
                  </div>
                  <a
                    href="/subscription"
                    className="bg-gray-900 text-white px-6 py-2 rounded-lg font-semibold hover:bg-gray-800 transition"
                  >
                    Manage Plan
                  </a>
                </div>
              </div>
            )}

            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">Recent Calls</h2>
                {business && (
                  <div className="flex gap-3">
                    {business.demo_mode && (
                      <DemoCallSimulator
                        businessId={business.id}
                        businessName={business.business_name}
                        voiceType={business.voice_type}
                        aiTone={business.ai_tone || 'professional'}
                        faqs={business.faqs || []}
                        customGreeting={business.custom_greeting}
                        onCallComplete={loadDashboardData}
                      />
                    )}
                    <CallSimulator businessId={business.id} onCallComplete={loadDashboardData} />
                  </div>
                )}
              </div>
              {calls.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600">No calls yet</p>
                  <p className="text-sm text-gray-500 mt-2">
                    Your AI receptionist is ready to answer calls
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Date</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Caller</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Duration</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Summary</th>
                      </tr>
                    </thead>
                    <tbody>
                      {calls.map((call) => (
                        <tr key={call.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4 text-gray-600">
                            {new Date(call.created_at).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-4 text-gray-900">
                            {call.caller_name || call.caller_phone || 'Unknown'}
                          </td>
                          <td className="py-3 px-4 text-gray-600">
                            {Math.floor(call.duration_seconds / 60)}:{(call.duration_seconds % 60).toString().padStart(2, '0')}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              call.status === 'completed' ? 'bg-green-100 text-green-700' :
                              call.status === 'missed' ? 'bg-yellow-100 text-yellow-700' :
                              'bg-red-100 text-red-700'
                            }`}>
                              {call.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-gray-600 max-w-xs truncate">
                            {call.summary || 'No summary'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
