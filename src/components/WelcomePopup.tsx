import React, { useState, useRef, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { CheckCircle, Users, BarChart3, Zap, Sparkles } from 'lucide-react';

interface WelcomePopupProps {
  isOpen: boolean;
  onComplete: () => void;
  onClose: () => void;
}

const WelcomePopup = ({ isOpen, onComplete, onClose }: WelcomePopupProps) => {
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const isAtBottom = container.scrollTop + container.clientHeight >= container.scrollHeight - 10;
    if (isAtBottom && !hasScrolledToBottom) {
      setHasScrolledToBottom(true);
    }
  };

  const handleComplete = () => {
    setHasScrolledToBottom(true);
    onComplete();
  };

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (container) {
      container.addEventListener('scroll', handleScroll);
      return () => container.removeEventListener('scroll', handleScroll);
    }
  }, [hasScrolledToBottom]);

  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent className="max-w-2xl max-h-[80vh] p-0 bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 border-purple-500/20 text-white">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="text-2xl font-bold text-center text-white flex items-center justify-center gap-2">
            <Sparkles className="w-6 h-6 text-purple-400" />
            Welcome to AuthorityRank!
            <Sparkles className="w-6 h-6 text-purple-400" />
          </DialogTitle>
        </DialogHeader>
        
        <div 
          ref={scrollContainerRef}
          className="px-6 py-4 overflow-y-auto flex-1"
          style={{ maxHeight: 'calc(80vh - 120px)' }}
        >
          <div className="space-y-6">
            {/* Hero Section */}
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardContent className="p-6 text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-blue-600 rounded-full mx-auto mb-4 flex items-center justify-center">
                  <BarChart3 className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">Transform Your Content Strategy</h3>
                <p className="text-gray-300">
                  AuthorityRank helps you automatically generate high-quality articles from YouTube content, 
                  building your authority and driving organic traffic.
                </p>
              </CardContent>
            </Card>

            {/* Features Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Zap className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-white mb-1">AI-Powered Generation</h4>
                      <p className="text-sm text-gray-300">
                        Our advanced AI transforms YouTube videos into SEO-optimized articles automatically.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Users className="w-5 h-5 text-green-400" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-white mb-1">Channel Management</h4>
                      <p className="text-sm text-gray-300">
                        Monitor multiple YouTube channels and automatically process new content.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                      <BarChart3 className="w-5 h-5 text-purple-400" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-white mb-1">Analytics & Insights</h4>
                      <p className="text-sm text-gray-300">
                        Track performance and optimize your content strategy with detailed analytics.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-orange-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                      <CheckCircle className="w-5 h-5 text-orange-400" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-white mb-1">WordPress Integration</h4>
                      <p className="text-sm text-gray-300">
                        Seamlessly publish generated articles directly to your WordPress site.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Getting Started */}
            <Card className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 border-purple-500/20">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-white mb-4">🚀 Ready to Get Started?</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-sm text-gray-300">
                    <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center text-white font-bold text-xs">1</div>
                    <span>Set up your content strategy and branding preferences</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-300">
                    <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center text-white font-bold text-xs">2</div>
                    <span>Add your YouTube channels to monitor for new content</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-300">
                    <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center text-white font-bold text-xs">3</div>
                    <span>Connect your WordPress site for automatic publishing</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-300">
                    <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center text-white font-bold text-xs">4</div>
                    <span>Watch as high-quality articles are generated automatically!</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Final Message */}
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardContent className="p-6 text-center">
                <h3 className="text-lg font-semibold text-white mb-2">Let's Build Your Authority Together! 💪</h3>
                <p className="text-gray-300">
                  You're now part of a community of content creators who are scaling their authority 
                  and driving more organic traffic than ever before.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="p-6 pt-0 flex gap-3 justify-center border-t border-white/10">
          <Button
            variant="outline"
            onClick={onClose}
            className="bg-white/5 border-white/20 text-white hover:bg-white/10"
          >
            Skip for Now
          </Button>
          <Button
            onClick={handleComplete}
            disabled={!hasScrolledToBottom}
            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-medium px-6"
          >
            {hasScrolledToBottom ? "Let's Get Started! 🎉" : "Scroll to Continue"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default WelcomePopup;