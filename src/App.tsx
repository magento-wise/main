import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { SidebarProvider } from '@/components/ui/sidebar';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider } from '@/hooks/useAuth';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AppSidebar from '@/components/AppSidebar';

// Import all your pages
import Index from '@/pages/Index';
import Dashboard from '@/pages/Dashboard';
import Strategy from '@/pages/Strategy';
import BannerSettings from '@/pages/BannerSettings';
import Channels from '@/pages/Channels';
import Billing from '@/pages/Billing';
import Settings from '@/pages/Settings';
import Integrations from '@/pages/Integrations';
import Support from '@/pages/Support';
import Admin from '@/pages/Admin';
import Login from '@/pages/Login';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import TranscriptLab from '@/dev/TranscriptLab';

// Check if Supabase is properly configured
const isSupabaseConfigured = import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY;

// Create a query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
    },
  },
});

// Conditional import of React Query Devtools (development only)
const ReactQueryDevtools = import.meta.env.DEV 
  ? React.lazy(() => import('@tanstack/react-query-devtools').then(module => ({ default: module.ReactQueryDevtools })))
  : null;

// Layout component that includes the sidebar for authenticated pages
const AppLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="flex h-screen">
      <AppSidebar />
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
};

export default function App() {
  // If Supabase is not configured, show a simple message
  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center max-w-md">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Configuration Required</h1>
          <p className="text-gray-600 mb-4">Supabase environment variables are not configured.</p>
          <div className="bg-gray-100 p-4 rounded text-left text-sm">
            <p className="font-semibold mb-2">Required Environment Variables:</p>
            <ul className="space-y-1">
              <li>• VITE_SUPABASE_URL</li>
              <li>• VITE_SUPABASE_ANON_KEY</li>
              <li>• VITE_API_URL (optional)</li>
            </ul>
          </div>
          <div className="mt-4 p-3 bg-blue-50 rounded">
            <p className="text-sm text-blue-800">
              <strong>Development:</strong> Set these in your .env file<br/>
              <strong>Production:</strong> Configure in your hosting platform
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SidebarProvider>
          <Router>
            <Routes>
              {/* Public routes - no sidebar */}
              <Route path="/" element={<Index />} />
              <Route path="/login" element={<Login />} />
              <Route path="/auth" element={<Login />} />
              
              {/* Protected routes with sidebar layout */}
              <Route path="/dashboard" element={<ProtectedRoute><AppLayout><Dashboard /></AppLayout></ProtectedRoute>} />
              <Route path="/strategy" element={<ProtectedRoute><AppLayout><Strategy /></AppLayout></ProtectedRoute>} />
              <Route path="/banner-settings" element={<ProtectedRoute><AppLayout><BannerSettings /></AppLayout></ProtectedRoute>} />
              <Route path="/channels" element={<ProtectedRoute><AppLayout><Channels /></AppLayout></ProtectedRoute>} />
              <Route path="/billing" element={<ProtectedRoute><AppLayout><Billing /></AppLayout></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute><AppLayout><Settings /></AppLayout></ProtectedRoute>} />
              <Route path="/integrations" element={<ProtectedRoute><AppLayout><Integrations /></AppLayout></ProtectedRoute>} />
              <Route path="/support" element={<ProtectedRoute><AppLayout><Support /></AppLayout></ProtectedRoute>} />
              
              {/* Admin routes with sidebar layout */}
              <Route path="/admin/*" element={<ProtectedRoute><AppLayout><Admin /></AppLayout></ProtectedRoute>} />
              
              {/* Developer/Test routes with sidebar layout */}
              <Route path="/transcript-lab" element={<ProtectedRoute><AppLayout><TranscriptLab orgId="543ee13b-2aee-46c0-bfde-c3ec127f6af0" /></AppLayout></ProtectedRoute>} />
              
              {/* Catch all - redirect to home */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Router>
          <Toaster />
        </SidebarProvider>
      </AuthProvider>
      {ReactQueryDevtools && (
        <React.Suspense fallback={null}>
          <ReactQueryDevtools initialIsOpen={false} />
        </React.Suspense>
      )}
    </QueryClientProvider>
  );
}
