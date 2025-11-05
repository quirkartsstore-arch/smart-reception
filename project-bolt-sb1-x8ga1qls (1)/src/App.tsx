import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Landing from './pages/Landing';
import SignUp from './pages/SignUp';
import SignIn from './pages/SignIn';
import Dashboard from './pages/Dashboard';
import BusinessSetup from './pages/BusinessSetup';
import Subscription from './pages/Subscription';
import AdminPanel from './pages/AdminPanel';

function Router() {
  const { user, profile, loading } = useAuth();
  const [path, setPath] = useState(window.location.pathname);

  useEffect(() => {
    const handleNavigation = () => {
      setPath(window.location.pathname);
    };

    window.addEventListener('popstate', handleNavigation);

    const originalPushState = window.history.pushState;
    window.history.pushState = function(...args) {
      originalPushState.apply(window.history, args);
      handleNavigation();
    };

    return () => {
      window.removeEventListener('popstate', handleNavigation);
      window.history.pushState = originalPushState;
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!user) {
    if (path === '/signup') return <SignUp />;
    if (path === '/signin') return <SignIn />;
    return <Landing />;
  }

  if (path === '/setup') return <BusinessSetup />;
  if (path === '/subscription') return <Subscription />;
  if (path === '/admin' && profile?.role === 'admin') return <AdminPanel />;
  if (path === '/' || path === '/signin' || path === '/signup') {
    window.history.pushState({}, '', '/dashboard');
    return <Dashboard />;
  }

  return <Dashboard />;
}

function App() {
  return (
    <AuthProvider>
      <Router />
    </AuthProvider>
  );
}

export default App;
