
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import HeroSection from '@/components/sections/HeroSection';
import FeaturesSection from '@/components/sections/FeaturesSection';
import TestimonialsSection from '@/components/sections/TestimonialsSection';
import ExamplesSection from '@/components/sections/ExamplesSection';
import FAQSection from '@/components/sections/FAQSection';
import Footer from '@/components/sections/Footer';

const Index = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // If user is authenticated, redirect to customer dashboard
    if (!loading && user) {
      navigate('/customer-dashboard');
    }
  }, [user, loading, navigate]);

  // Show loading state while checking authentication
  if (loading) {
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
