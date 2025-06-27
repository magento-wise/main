
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import HeroSection from '@/components/sections/HeroSection';
import FeaturesSection from '@/components/sections/FeaturesSection';
import TestimonialsSection from '@/components/sections/TestimonialsSection';
import ExamplesSection from '@/components/sections/ExamplesSection';
import FAQSection from '@/components/sections/FAQSection';
import Footer from '@/components/sections/Footer';
import CustomerDataDiagnostic from '@/components/CustomerDataDiagnostic';

const Index = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  console.log('Index: user=', user?.email, 'loading=', loading);

  // Check if user is an owner
  const { data: ownerConfig, isLoading: ownerLoading } = useQuery({
    queryKey: ['ownerConfig', user?.id],
    queryFn: async () => {
      if (!user) return null;
      console.log('Checking owner config for user:', user.id);
      const { data, error } = await supabase
        .from('owner_config')
        .select('*')
        .eq('owner_user_id', user.id)
        .maybeSingle();
      
      if (error) {
        console.error('Owner config error:', error);
        throw error;
      }
      console.log('Owner config result:', data);
      return data;
    },
    enabled: !!user && !loading
  });

  // Check if user is a customer - only run this if user is NOT an owner
  const { data: customerData, isLoading: customerLoading } = useQuery({
    queryKey: ['customer', user?.id],
    queryFn: async () => {
      if (!user) return null;
      console.log('Checking customer data for user:', user.id);
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (error) {
        console.error('Customer data error:', error);
        throw error;
      }
      console.log('Customer data result:', data);
      return data;
    },
    enabled: !!user && !loading && !ownerLoading && !ownerConfig
  });

  useEffect(() => {
    console.log('Index useEffect: user=', user?.email, 'loading=', loading, 'ownerLoading=', ownerLoading, 'customerLoading=', customerLoading);
    
    // Don't redirect while still loading authentication state
    if (loading) {
      console.log('Still loading auth, waiting...');
      return;
    }

    if (user) {
      console.log('User authenticated, checking role...');
      console.log('Owner config:', ownerConfig);
      console.log('Customer data:', customerData);
      
      // Wait for owner check to complete
      if (ownerLoading) {
        console.log('Owner check still loading, waiting...');
        return;
      }
      
      // SECURITY FIX: Only redirect to admin if user is actually an owner
      if (ownerConfig) {
        console.log('User is owner, redirecting to admin page');
        navigate('/admin', { replace: true });
        return;
      }
      
      // Wait for customer check to complete if not an owner
      if (customerLoading) {
        console.log('Customer check still loading, waiting...');
        return;
      }
      
      // If user is a customer, redirect to dashboard (changed from /articles to /dashboard)
      if (customerData) {
        console.log('User is customer, redirecting to dashboard');
        navigate('/dashboard', { replace: true });
        return;
      }
      
      // If user exists but no customer record and not an owner, redirect to welcome
      console.log('User has no role, redirecting to welcome');
      navigate('/welcome', { replace: true });
    } else {
      console.log('No user, showing homepage');
    }
  }, [user, loading, ownerLoading, customerLoading, ownerConfig, customerData, navigate]);

  // Show loading state while checking authentication
  if (loading) {
    console.log('Showing loading state - auth loading');
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-lg">Loading...</div>
      </div>
    );
  }

  // Show loading state while checking user roles (only if we have a user)
  if (user && (ownerLoading || (customerLoading && !ownerConfig))) {
    console.log('Showing loading state - role checking');
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-lg">Loading...</div>
      </div>
    );
  }

  // Show diagnostic component for authenticated users who might have data issues
  if (user && !ownerConfig && !customerData && !ownerLoading && !customerLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-white mb-2">Account Setup Required</h1>
            <p className="text-gray-300">Let's set up your account properly.</p>
          </div>
          <CustomerDataDiagnostic />
        </div>
      </div>
    );
  }

  // Only show the homepage content if user is not authenticated
  if (!user) {
    console.log('Showing homepage for non-authenticated user');
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <HeroSection />
        <FeaturesSection />
        <TestimonialsSection />
        <ExamplesSection />
        <FAQSection />
        <Footer />
      </div>
    );
  }

  // This should rarely be reached now
  console.log('Fallback: showing redirect loading state');
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
      <div className="text-white text-lg">Redirecting...</div>
    </div>
  );
};

export default Index;
