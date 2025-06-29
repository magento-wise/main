
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import HeroSection from '@/components/sections/HeroSection';
import FeaturesSection from '@/components/sections/FeaturesSection';
import TestimonialsSection from '@/components/sections/TestimonialsSection';
import ExamplesSection from '@/components/sections/ExamplesSection';
import FAQSection from '@/components/sections/FAQSection';
import Footer from '@/components/sections/Footer';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { LogIn, User, LogOut } from 'lucide-react';

const Index = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen">
      {/* Navigation Bar */}
      <nav className="fixed top-0 right-0 z-50 p-4">
        <Card className="bg-white/90 backdrop-blur-sm">
          <CardContent className="p-4">
            {user ? (
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  <span className="text-sm">{user.email}</span>
                </div>
                <Button 
                  onClick={signOut}
                  variant="outline"
                  size="sm"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Sign Out
                </Button>
              </div>
            ) : (
              <Button 
                onClick={() => navigate('/auth')}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <LogIn className="w-4 h-4 mr-2" />
                Sign In
              </Button>
            )}
          </CardContent>
        </Card>
      </nav>

      {/* Debug Panel - Fixed position */}
      <div className="fixed top-4 left-4 z-50">
        <Card className="bg-white/90 backdrop-blur-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Auth Status</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-xs space-y-1">
              <p>User: {user ? 'Logged in' : 'Not logged in'}</p>
              {user && <p>Email: {user.email}</p>}
            </div>
            <div className="flex gap-2 mt-2">
              <Button 
                size="sm" 
                className="flex-1" 
                onClick={() => navigate('/auth')}
              >
                Auth Page
              </Button>
              <Button 
                size="sm" 
                variant="outline"
                className="flex-1" 
                onClick={() => navigate('/simple-auth')}
              >
                Simple Auth
              </Button>
            </div>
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
