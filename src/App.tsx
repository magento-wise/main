
import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from "@/components/ui/toaster";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/hooks/useAuth';
import ErrorBoundary from '@/components/ErrorBoundary';

// Import pages
import Index from '@/pages/Index';
import Auth from '@/pages/Auth';
import SimpleAuth from '@/pages/SimpleAuth';
import Dashboard from '@/pages/Dashboard';
import NotFound from '@/pages/NotFound';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  console.log('🚀 App component rendering...');
  
  try {
    return (
      <ErrorBoundary>
        <Router>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <div className="min-h-screen bg-background">
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/auth" element={<Auth />} />
                  <Route path="/simple-auth" element={<SimpleAuth />} />
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </div>
            </AuthProvider>
            <Toaster />
          </QueryClientProvider>
        </Router>
      </ErrorBoundary>
    );
  } catch (error) {
    console.error('🔥 App component render error:', error);
    throw error;
  }
}

export default App;
