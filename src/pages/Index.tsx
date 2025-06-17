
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

const Index = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  // Check if user is an owner
  const { data: ownerConfig, isLoading: ownerLoading } = useQuery({
    queryKey: ['ownerConfig', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('owner_config')
        .select('*')
        .eq('owner_user_id', user.id)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
    enabled: !!user
  });

  // Check if user is a customer - only run this if user is NOT an owner
  const { data: customerData, isLoading: customerLoading } = useQuery({
    queryKey: ['customer', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
    enabled: !!user && !ownerLoading && !ownerConfig
  });

  useEffect(() => {
    // Don't redirect while still loading authentication state
    if (loading) return;

    if (user) {
      console.log('User authenticated, checking role...');
      console.log('Owner config:', ownerConfig);
      
      // Wait for owner check to complete
      if (ownerLoading) return;
      
      // SECURITY FIX: Only redirect to admin if user is actually an owner
      if (ownerConfig) {
        console.log('User is owner, redirecting to admin page');
        navigate('/admin', { replace: true });
        return;
      }
      
      // Wait for customer check to complete if not an owner
      if (customerLoading) return;
      
      console.log('Customer data:', customerData);
      
      // If user is a customer, redirect to articles
      if (customerData) {
        console.log('User is customer, redirecting to articles');
        navigate('/articles', { replace: true });
        return;
      }
      
      // If user exists but no customer record and not an owner, redirect to setup
      console.log('User has no role, redirecting to setup');
      navigate('/setup', { replace: true });
    }
  }, [user, loading, ownerLoading, customerLoading, ownerConfig, customerData, navigate]);

  // Show loading state while checking authentication or user roles
  if (loading || (user && (ownerLoading || customerLoading))) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-lg">Loading...</div>
      </div>
    );
  }

  // Only show the homepage content if user is not authenticated
  if (!user) {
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

  // Return loading while redirecting (this shouldn't be visible for long)
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
      <div className="text-white text-lg">Redirecting...</div>
    </div>
  );
};

export default Index;
