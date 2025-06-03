
import HeroSection from '@/components/sections/HeroSection';
import FeaturesSection from '@/components/sections/FeaturesSection';
import ExamplesSection from '@/components/sections/ExamplesSection';
import TestimonialsSection from '@/components/sections/TestimonialsSection';
import RegistrationForm from '@/components/sections/RegistrationForm';
import Footer from '@/components/sections/Footer';

const Index = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <HeroSection />
      <FeaturesSection />
      <ExamplesSection />
      <TestimonialsSection />
      <RegistrationForm />
      <Footer />
    </div>
  );
};

export default Index;
