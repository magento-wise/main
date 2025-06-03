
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
    if (!loading && !ownerLoading && user) {
      console.log('User authenticated, checking role...');
      console.log('Owner config:', ownerConfig);
      
      // Whether the user is already an owner or a new user, redirect to admin panel
      // Removing the old conditional that required ownerConfig to exist
      console.log('Redirecting to admin page');
      navigate('/admin');
      return;
      
      // This code below will no longer be executed because of the return above
      // Only check customer data if user is NOT an owner and customer query is complete
      if (!customerLoading) {
        console.log('Customer data:', customerData);
        
        // If user is a customer, redirect to customer dashboard
        if (customerData) {
          console.log('User is customer, redirecting to customer dashboard');
          navigate('/customer-dashboard');
          return;
        }
        
        // If user exists but no customer record and not an owner, redirect to setup
        console.log('User has no role, redirecting to setup');
        navigate('/setup');
      }
    }
  }, [user, loading, ownerLoading, customerLoading, ownerConfig, customerData, navigate]);

  // Show loading state while checking authentication
  if (loading || ownerLoading || (user && !ownerConfig && customerLoading)) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white">Loading...</div>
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

  // Return null while redirecting (this shouldn't be visible)
  return null;
};

export default Index;
