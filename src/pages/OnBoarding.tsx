import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BookOpen, Play, RotateCcw } from 'lucide-react';
import { useOnboarding } from '@/hooks/useOnboarding';
import OnboardingOverlay from '@/components/onboarding/OnboardingOverlay';

const OnBoarding = () => {
  const { isOnboarding, startOnboarding } = useOnboarding();

  const handleStartOnboarding = () => {
    startOnboarding();
  };

  // Auto-start onboarding when page loads
  React.useEffect(() => {
    if (!isOnboarding) {
      startOnboarding();
    }
  }, [isOnboarding, startOnboarding]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 py-12">
      <div className="container mx-auto px-6">
        <div className="max-w-2xl mx-auto">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader className="text-center">
              <div className="flex justify-center mb-4">
                <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                  <BookOpen className="w-8 h-8 text-white" />
                </div>
              </div>
              <CardTitle className="text-3xl font-bold text-white mb-2">
                OnBoarding Flow
              </CardTitle>
              <CardDescription className="text-gray-300 text-lg">
                Developer tool to manually trigger the onboarding experience
              </CardDescription>
            </CardHeader>
            
            <CardContent className="space-y-6">
              <div className="text-center">
                <p className="text-gray-300 mb-8">
                  This developer tool allows you to manually trigger the onboarding popup that new users see when they first log in. 
                  Use this to test and review the onboarding experience.
                </p>

                <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-6 mb-6">
                  <h3 className="text-xl font-semibold text-white mb-2">Onboarding Includes:</h3>
                  <ul className="text-gray-300 text-left space-y-2">
                    <li>• Content Strategy & Voice setup</li>
                    <li>• YouTube Channels connection</li>
                    <li>• WordPress publishing configuration</li>
                  </ul>
                </div>

                <Button
                  onClick={handleStartOnboarding}
                  disabled={isOnboarding}
                  className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold py-3 px-8 text-lg"
                >
                  {isOnboarding ? (
                    <>
                      <RotateCcw className="w-5 h-5 mr-2 animate-spin" />
                      Onboarding Active
                    </>
                  ) : (
                    <>
                      <Play className="w-5 h-5 mr-2" />
                      Start OnBoarding
                    </>
                  )}
                </Button>

                {isOnboarding && (
                  <p className="text-green-400 text-sm mt-4">
                    ✓ Onboarding popup is now active - check the overlay
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Render the onboarding overlay if active */}
      <OnboardingOverlay />
    </div>
  );
};

export default OnBoarding;