
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import HeroSection from '@/components/sections/HeroSection';
import FeaturesSection from '@/components/sections/FeaturesSection';
import TestimonialsSection from '@/components/sections/TestimonialsSection';
import ExamplesSection from '@/components/sections/ExamplesSection';
import FAQSection from '@/components/sections/FAQSection';
import Footer from '@/components/sections/Footer';
import { useAuth } from '@/hooks/useAuth';

const Index = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen">
      {/* Debug Panel - Fixed position */}
      <div className="fixed top-4 right-4 z-50">
        <Card className="bg-white/90 backdrop-blur-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Auth Status</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-xs space-y-1">
              <p>User: {user ? 'Logged in' : 'Not logged in'}</p>
              {user && <p>Email: {user.email}</p>}
            </div>
            <Button 
              size="sm" 
              className="mt-2 w-full" 
              onClick={() => window.location.href = '/auth'}
            >
              Test Auth
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <HeroSection />
      <FeaturesSection />
      <TestimonialsSection />
      <ExamplesSection />
      <FAQSection />
      <Footer />
    </div>
  );
};

export default Index;
