
import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import AuthDebugger from '@/components/auth/AuthDebugger';
import { HeroSection } from "@/components/sections/HeroSection";
import { FeaturesSection } from "@/components/sections/FeaturesSection";
import { TestimonialsSection } from "@/components/sections/TestimonialsSection";
import { ExamplesSection } from "@/components/sections/ExamplesSection";
import { FAQSection } from "@/components/sections/FAQSection";
import { Footer } from "@/components/sections/Footer";

const Index = () => {
  const [showDebugger, setShowDebugger] = useState(false);

  return (
    <div className="min-h-screen">
      {/* Debug Toggle Button - Fixed position */}
      <div className="fixed top-4 right-4 z-50">
        <Button
          onClick={() => setShowDebugger(!showDebugger)}
          variant="outline"
          size="sm"
          className="bg-white/90 backdrop-blur-sm"
        >
          🔍 {showDebugger ? 'Hide' : 'Show'} Debugger
        </Button>
      </div>

      {/* Debugger Panel */}
      {showDebugger && (
        <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="max-w-6xl mx-auto">
            <Card className="bg-white shadow-2xl">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>🔍 Authentication Debugger</CardTitle>
                <Button
                  onClick={() => setShowDebugger(false)}
                  variant="outline"
                  size="sm"
                >
                  ✕ Close
                </Button>
              </CardHeader>
              <CardContent>
                <AuthDebugger />
              </CardContent>
            </Card>
          </div>
        </div>
      )}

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
