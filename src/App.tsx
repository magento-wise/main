
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { AuthProvider } from '@/contexts/AuthProvider';
import LandingPage from '@/pages/LandingPage';
import Auth from '@/pages/Auth';
import CustomerDashboard from '@/pages/CustomerDashboard';
import AdminDashboard from '@/pages/AdminDashboard';
import Integrations from '@/pages/Integrations';
import DevTools from '@/pages/DevTools';
import NotFound from '@/pages/NotFound';
import Setup from '@/pages/Setup';
import { SecurityGuard } from '@/components/security/SecurityGuard';
import { OnboardingProvider } from '@/components/onboarding/OnboardingProvider';
import './App.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SecurityGuard>
          <OnboardingProvider>
            <Router>
              <div className="min-h-screen">
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/auth" element={<Auth />} />
                  <Route path="/setup" element={<Setup />} />
                  <Route path="/customer-dashboard" element={<CustomerDashboard />} />
                  <Route path="/admin-dashboard" element={<AdminDashboard />} />
                  <Route path="/integrations" element={<Integrations />} />
                  <Route path="/dev-tools" element={<DevTools />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </div>
              <Toaster />
            </Router>
          </OnboardingProvider>
        </SecurityGuard>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
