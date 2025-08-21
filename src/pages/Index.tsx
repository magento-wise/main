
import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import HeroSection from '@/components/sections/HeroSection';
import ProblemSolutionSection from '@/components/sections/ProblemSolutionSection';
import ProcessingSection from '@/components/sections/ProcessingSection';
import HowItWorksSection from '@/components/sections/HowItWorksSection';
import FeaturesSection from '@/components/sections/FeaturesSection';
import PricingSection from '@/components/sections/PricingSection';
import SocialProofSection from '@/components/sections/SocialProofSection';
import TestimonialsSection from '@/components/sections/TestimonialsSection';
import FinalCTASection from '@/components/sections/FinalCTASection';
import Footer from '@/components/sections/Footer';
import CustomerDataDiagnostic from '@/components/CustomerDataDiagnostic';
import { SmartLightingProvider } from '@/components/SmartLightingProvider';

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
      const { data: ownerConfigArray, error } = await supabase
        .from('owner_config')
        .select('*')
        .eq('owner_user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1);

      const data = ownerConfigArray?.[0];
      
      if (error) {
        console.error('Owner config error:', error);
        throw error;
      }
      console.log('Owner config result:', data);
      return data;
    },
    enabled: !!user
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
    enabled: !!user && !ownerLoading && !ownerConfig
  });

  const location = useLocation();
  
  useEffect(() => {
    // Only redirect if we're actually on the index page (/ or /dashboard)
    if (location.pathname !== '/' && location.pathname !== '/dashboard') {
      return;
    }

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
      
      // If user is a customer, check if they're a first-time user
      if (customerData) {
        // Check if customer was created in the last 5 minutes (first-time user)
        const customerCreatedAt = new Date(customerData.created_at);
        const now = new Date();
        const timeDifference = now.getTime() - customerCreatedAt.getTime();
        const minutesSinceCreation = timeDifference / (1000 * 60);
        
        if (minutesSinceCreation <= 5) {
          console.log('First-time user detected, redirecting to channel recommendations');
          navigate('/smart-youtube-recommendations', { replace: true });
          return;
        }
        
        console.log('User is returning customer, redirecting to dashboard');
        navigate('/dashboard', { replace: true });
        return;
      }
      
      // If user exists but no customer record and not an owner, redirect to welcome
      console.log('User has no role, redirecting to welcome');
      navigate('/welcome', { replace: true });
    } else {
      console.log('No user, showing homepage');
    }
  }, [user, loading, ownerLoading, customerLoading, ownerConfig, customerData, navigate, location]);

  // Show loading state while checking authentication or user roles
  if (loading || (user && (ownerLoading || customerLoading))) {
    console.log('Showing loading state');
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-lg">Loading...</div>
      </div>
    );
  }

  // Show diagnostic component for authenticated users who might have data issues
  if (user && !ownerConfig && !customerData) {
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
      <SmartLightingProvider>
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white">
          <HeroSection />
          <ProblemSolutionSection />
          <ProcessingSection />
          <HowItWorksSection />
          <FeaturesSection />
          <PricingSection />
          <SocialProofSection />
          <TestimonialsSection />
          <FinalCTASection />
          <Footer />
        </div>
      </SmartLightingProvider>
    );
  }

  // Return loading while redirecting (this shouldn't be visible for long)
  console.log('Showing redirect loading state');
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
      <div className="text-white text-lg">Redirecting...</div>
    </div>
  );
};

export default Index;
