import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Subscription } from '../lib/supabase';
import { Phone, LogOut, CheckCircle } from 'lucide-react';

const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    price: 49,
    callLimit: 100,
    features: [
      'Up to 100 calls/month',
      '2 voice options',
      'Email summaries',
      'Basic analytics',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 99,
    callLimit: 500,
    features: [
      'Up to 500 calls/month',
      'All voice options',
      'Email & WhatsApp summaries',
      'Advanced analytics',
      'Priority support',
    ],
    popular: true,
  },
  {
    id: 'business',
    name: 'Business',
    price: 199,
    callLimit: 999999,
    features: [
      'Unlimited calls',
      'Custom voice cloning',
      'All notification methods',
      'Full analytics suite',
      'Dedicated support',
      'API access',
    ],
  },
];

export default function SubscriptionPage() {
  const { user, signOut } = useAuth();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadSubscription();
  }, [user]);

  const loadSubscription = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;
      setSubscription(data);
    } catch (error) {
      console.error('Error loading subscription:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async (planType: string) => {
    if (!user) return;

    setUpdating(true);
    setMessage('');

    try {
      const plan = PLANS.find(p => p.id === planType);
      if (!plan) throw new Error('Invalid plan');

      if (subscription) {
        const { error } = await supabase
          .from('subscriptions')
          .update({
            plan_type: planType,
            call_limit: plan.callLimit,
            status: 'active',
          })
          .eq('id', subscription.id);

        if (error) throw error;
        setMessage('Plan updated successfully!');
      } else {
        const { error } = await supabase
          .from('subscriptions')
          .insert({
            user_id: user.id,
            plan_type: planType,
            call_limit: plan.callLimit,
            status: 'active',
          });

        if (error) throw error;
        setMessage('Subscription created successfully!');
      }

      await loadSubscription();
    } catch (error: any) {
      setMessage(error.message || 'Failed to update subscription');
    } finally {
      setUpdating(false);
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
                <LogOut className="w-6 h-6" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Manage Your Subscription</h1>
          <p className="text-gray-600">
            {subscription
              ? `You're currently on the ${subscription.plan_type} plan`
              : 'Choose a plan to get started'}
          </p>
        </div>

        {message && (
          <div className={`max-w-2xl mx-auto p-4 rounded-lg mb-8 ${
            message.includes('success') ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'
          }`}>
            {message}
          </div>
        )}

        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {PLANS.map((plan) => {
            const isCurrentPlan = subscription?.plan_type === plan.id;

            return (
              <div
                key={plan.id}
                className={`bg-white rounded-2xl shadow-lg p-8 ${
                  plan.popular ? 'border-2 border-blue-600 relative' : 'border-2 border-gray-200'
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-blue-600 text-white px-4 py-1 rounded-full text-sm font-semibold">
                    Most Popular
                  </div>
                )}
                <h3 className="text-2xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                <div className="mb-6">
                  <span className="text-4xl font-bold text-gray-900">${plan.price}</span>
                  <span className="text-gray-600">/month</span>
                </div>
                <ul className="space-y-4 mb-8">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">{feature}</span>
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => handleUpgrade(plan.id)}
                  disabled={updating || isCurrentPlan}
                  className={`block w-full text-center py-3 rounded-lg font-semibold transition ${
                    isCurrentPlan
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      : plan.popular
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-gray-900 text-white hover:bg-gray-800'
                  }`}
                >
                  {isCurrentPlan ? 'Current Plan' : updating ? 'Processing...' : 'Select Plan'}
                </button>
              </div>
            );
          })}
        </div>

        <div className="max-w-2xl mx-auto mt-12 bg-blue-50 rounded-lg p-6">
          <h3 className="font-bold text-gray-900 mb-2">Payment Integration</h3>
          <p className="text-gray-700 text-sm leading-relaxed">
            This demo uses simulated payments. In production, integrate with LemonSqueezy or Paddle
            for secure payment processing. The subscription will be updated when payment is confirmed
            through webhook events.
          </p>
        </div>
      </div>
    </div>
  );
}
