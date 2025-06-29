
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

  console.log('=== Index Page Render ===', { 
    hasUser: !!user, 
    loading, 
    userEmail: user?.email 
  });

  // Check if user is an owner - only if we have a user and auth is not loading
  const { data: ownerConfig, isLoading: ownerLoading, error: ownerError } = useQuery({
    queryKey: ['ownerConfig', user?.id],
    queryFn: async () => {
      if (!user) {
        console.log('No user, skipping owner check');
        return null;
      }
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
    enabled: !!user && !loading,
    retry: false
  });

  // Check if user is a customer - only if user exists, not loading, and not an owner
  const { data: customerData, isLoading: customerLoading, error: customerError } = useQuery({
    queryKey: ['customer', user?.id],
    queryFn: async () => {
      if (!user) {
        console.log('No user, skipping customer check');
        return null;
      }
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
    enabled: !!user && !loading && !ownerLoading && !ownerConfig,
    retry: false
  });

  useEffect(() => {
    console.log('=== Index useEffect ===', { 
      hasUser: !!user, 
      loading, 
      ownerLoading, 
      customerLoading,
      hasOwnerConfig: !!ownerConfig,
      hasCustomerData: !!customerData,
      ownerError,
      customerError
    });
    
    // Don't redirect while still loading authentication state
    if (loading) {
      console.log('Auth still loading, waiting...');
      return;
    }

    // If no user, stay on homepage
    if (!user) {
      console.log('No user, showing homepage');
      return;
    }

    console.log('User authenticated, checking role...');
    
    // Wait for owner check to complete if it's running
    if (ownerLoading) {
      console.log('Owner check still loading, waiting...');
      return;
    }
    
    // If user is an owner, redirect to admin
    if (ownerConfig) {
      console.log('User is owner, redirecting to admin page');
      navigate('/admin', { replace: true });
      return;
    }
    
    // Wait for customer check to complete if it's running
    if (customerLoading) {
      console.log('Customer check still loading, waiting...');
      return;
    }
    
    // If user is a customer, redirect to dashboard
    if (customerData) {
      console.log('User is customer, redirecting to dashboard');
      navigate('/dashboard', { replace: true });
      return;
    }
    
    // If user exists but no customer record and not an owner, redirect to welcome
    console.log('User has no defined role, redirecting to welcome');
    navigate('/welcome', { replace: true });
  }, [user, loading, ownerLoading, customerLoading, ownerConfig, customerData, navigate, ownerError, customerError]);

  // Show loading state while checking authentication
  if (loading) {
    console.log('Showing auth loading state');
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-lg">Loading authentication...</div>
      </div>
    );
  }

  // Show loading state while checking user roles (only if we have a user)
  if (user && (ownerLoading || customerLoading)) {
    console.log('Showing role checking loading state');
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-lg">Loading user data...</div>
      </div>
    );
  }

  // Show diagnostic component for authenticated users who might have data issues
  if (user && !ownerConfig && !customerData && !ownerLoading && !customerLoading) {
    console.log('Showing diagnostic page for user without role');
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

  // Show the homepage content if user is not authenticated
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
