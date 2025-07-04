
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, ArrowRight, Sparkles } from 'lucide-react';

const Welcome = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  const handleContinue = () => {
    navigate('/setup');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 py-12">
      <div className="container mx-auto px-6">
        <div className="max-w-2xl mx-auto">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader className="text-center pb-6">
              <div className="flex justify-center mb-4">
                <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-blue-500 rounded-full flex items-center justify-center">
                  <Sparkles className="w-8 h-8 text-white" />
                </div>
              </div>
              <CardTitle className="text-3xl font-bold text-foreground mb-2">
                Welcome to <span className="bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">AuthorityRank</span>!
              </CardTitle>
              <CardDescription className="text-muted-foreground text-lg">
                You're just a few steps away from building authority in your niche
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="text-center mb-8">
                <p className="text-foreground text-lg mb-6">
                  Thank you for joining AuthorityRank! You're now part of an exclusive community that's transforming how businesses build authority online.
                </p>
                
                <div className="grid gap-4 mb-8">
                  <div className="flex items-center space-x-3 text-left">
                    <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
                    <span className="text-foreground">Account created successfully</span>
                  </div>
                  <div className="flex items-center space-x-3 text-left">
                    <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
                    <span className="text-foreground">Access to trending content automation</span>
                  </div>
                  <div className="flex items-center space-x-3 text-left">
                    <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
                    <span className="text-foreground">SEO-optimized content generation</span>
                  </div>
                  <div className="flex items-center space-x-3 text-left">
                    <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
                    <span className="text-foreground">WordPress integration ready</span>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-green-500/10 to-blue-500/10 border border-green-500/20 rounded-lg p-6 mb-6">
                  <h3 className="text-xl font-semibold text-foreground mb-2">What's Next?</h3>
                  <p className="text-muted-foreground">
                    Let's set up your account with your WordPress site and content preferences. This will only take a few minutes!
                  </p>
                </div>

                <Button
                  onClick={handleContinue}
                  className="w-full bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white font-semibold py-3 text-lg"
                >
                  Continue to Setup
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>

                <p className="text-muted-foreground text-sm mt-4">
                  Setup takes less than 5 minutes
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Welcome;
