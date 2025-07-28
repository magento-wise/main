import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BookOpen, ArrowRight } from 'lucide-react';

const Onboarding = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Redirect to the main onboarding flow
    navigate('/onboarding', { replace: true });
  }, [navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-6">
      <Card className="w-full max-w-md bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center">
            <BookOpen className="w-8 h-8 text-blue-400" />
          </div>
          <CardTitle className="text-white text-xl">Onboarding</CardTitle>
          <CardDescription className="text-gray-300">
            Redirecting to the main onboarding flow...
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center">
          <Button onClick={() => navigate('/onboarding')}>
            <ArrowRight className="w-4 h-4 mr-2" />
            Continue to Onboarding
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default Onboarding;