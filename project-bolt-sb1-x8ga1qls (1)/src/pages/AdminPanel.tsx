import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Profile, Business, Subscription, Call } from '../lib/supabase';
import { Phone, LogOut, Users, DollarSign, TrendingUp } from 'lucide-react';

type UserWithData = Profile & {
  businesses: Business[];
  subscriptions: Subscription[];
  callCount: number;
};

export default function AdminPanel() {
  const { profile, signOut } = useAuth();
  const [users, setUsers] = useState<UserWithData[]>([]);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [totalCalls, setTotalCalls] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.role !== 'admin') {
      window.location.href = '/dashboard';
      return;
    }
    loadAdminData();
  }, [profile]);

  const loadAdminData = async () => {
    try {
      const [profilesRes, businessesRes, subscriptionsRes, callsRes] = await Promise.all([
        supabase.from('profiles').select('*').neq('role', 'admin'),
        supabase.from('businesses').select('*'),
        supabase.from('subscriptions').select('*'),
        supabase.from('calls').select('business_id'),
      ]);

      if (profilesRes.data && businessesRes.data && subscriptionsRes.data && callsRes.data) {
        const usersWithData: UserWithData[] = profilesRes.data.map(profile => {
          const userBusinesses = businessesRes.data.filter(b => b.user_id === profile.id);
          const userSubscriptions = subscriptionsRes.data.filter(s => s.user_id === profile.id);
          const businessIds = userBusinesses.map(b => b.id);
          const callCount = callsRes.data.filter(c => businessIds.includes(c.business_id)).length;

          return {
            ...profile,
            businesses: userBusinesses,
            subscriptions: userSubscriptions,
            callCount,
          };
        });

        setUsers(usersWithData);
        setTotalCalls(callsRes.data.length);

        const revenue = subscriptionsRes.data.reduce((sum, sub) => {
          if (sub.status !== 'active') return sum;
          const prices = { starter: 49, pro: 99, business: 199 };
          return sum + (prices[sub.plan_type as keyof typeof prices] || 0);
        }, 0);
        setTotalRevenue(revenue);
      }
    } catch (error) {
      console.error('Error loading admin data:', error);
    } finally {
      setLoading(false);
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
              <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-semibold">
                ADMIN
              </span>
            </div>
            <button
              onClick={signOut}
              className="flex items-center gap-2 text-gray-700 hover:text-gray-900 transition"
            >
              <LogOut className="w-5 h-5" />
              Sign Out
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Admin Dashboard</h1>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-blue-100 p-3 rounded-lg">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <span className="text-3xl font-bold text-gray-900">{users.length}</span>
            </div>
            <h3 className="text-gray-600 font-medium">Total Users</h3>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-green-100 p-3 rounded-lg">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
              <span className="text-3xl font-bold text-gray-900">${totalRevenue}</span>
            </div>
            <h3 className="text-gray-600 font-medium">Monthly Revenue</h3>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-purple-100 p-3 rounded-lg">
                <TrendingUp className="w-6 h-6 text-purple-600" />
              </div>
              <span className="text-3xl font-bold text-gray-900">{totalCalls}</span>
            </div>
            <h3 className="text-gray-600 font-medium">Total Calls Handled</h3>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Users Overview</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">User</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Email</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Business</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Plan</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Calls</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const subscription = user.subscriptions[0];
                  const business = user.businesses[0];

                  return (
                    <tr key={user.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-gray-900 font-medium">
                        {user.full_name || 'N/A'}
                      </td>
                      <td className="py-3 px-4 text-gray-600">{user.email}</td>
                      <td className="py-3 px-4 text-gray-600">
                        {business?.business_name || 'Not setup'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="capitalize font-medium text-gray-900">
                          {subscription?.plan_type || 'N/A'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-600">{user.callCount}</td>
                      <td className="py-3 px-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          subscription?.status === 'active'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}>
                          {subscription?.status || 'inactive'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {new Date(user.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
