import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Youtube, Brain, FileText, Globe, TrendingUp, Check, Clock, Search, BarChart3, DollarSign, Target, Zap, Crown } from 'lucide-react';
import AuthButton from '@/components/AuthButton';
import { useSmartLightingContext } from '@/components/SmartLightingProvider';
const HeroSection = () => {
  const { triggerLighting } = useSmartLightingContext();
  const heroRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const demoRef = useRef<HTMLVideoElement>(null);
  const aeoGeoRef = useRef<HTMLDivElement>(null);

  const benefits = ["Zero manual work - fully automated content pipeline", "Latest industry insights from leading YouTube channels", "Published directly to your website's blog section", "Boost SEO rankings & ChatGPT/AI search visibility"];
  const painPoints = [
    {
    icon: Clock,
    title: "⏰ Time Pain",
    description: "Spending 15+ hours per week researching trending topics, analyzing competitors, and writing quality content - only to publish 1-2 posts that barely get noticed"
  }, {
    icon: Search,
    title: "🔍 Research & Discovery Pain",
    description: "Struggling to find what content actually works in your industry while your competitors seem to always know the trending topics"
  }, {
    icon: BarChart3,
    title: "📈 Ranking Pain",
    description: "Creating content that gets buried on page 3 of Google while your competitors dominate the first page with similar expertise"
  }, {
    icon: DollarSign,
    title: "💰 Cost Pain",
    description: "Paying $3,000-$8,000/month for content agencies that produce generic content that doesn't position you as the industry expert"
  }, {
    icon: Target,
    title: "🎯 Relevance Pain",
    description: "Publishing content that doesn't resonate with your audience because you're guessing what topics matter instead of knowing what actually works"
  }, {
    icon: Zap,
    title: "⚡ Speed Pain",
    description: "By the time you research, write, and publish content about a trending topic, the opportunity has already passed and competitors have captured the attention"
  }, {
    icon: Crown,
    title: "🏆 Authority Pain",
    description: "Watching less knowledgeable competitors build authority faster because they consistently publish more relevant, timely content"
  }];
  const processSteps = [
    {
    title: "You Choose the Leaders",
    description: "Pick the most trusted voices in your niche."
  }, {
    title: "We Monitor Trends",
    description: "Stay ahead—never miss a trending topic again."
  }, {
    title: "AI Transforms Content",
    description: "We turn top videos into expert blog articles in minutes."
  }, {
    title: "Auto-Publish While You Sleep",
    description: "Fresh, optimized content goes live without lifting a finger."
  }];

  // Scroll detection for hero section
  useEffect(() => {
    const handleScroll = () => {
      if (heroRef.current) {
        const rect = heroRef.current.getBoundingClientRect();
        const isVisible = rect.top < window.innerHeight && rect.bottom > 0;
        
        if (isVisible) {
          triggerLighting('hero_scroll');
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [triggerLighting]);

  // AEO/GEO visibility detection
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            triggerLighting('aeo_geo_view');
          }
        });
      },
      { threshold: 0.5 }
    );

    if (aeoGeoRef.current) {
      observer.observe(aeoGeoRef.current);
    }

    return () => observer.disconnect();
  }, [triggerLighting]);

  const handleCtaHover = () => {
    triggerLighting('cta_hover');
  };

  const handleDemoPlay = () => {
    triggerLighting('demo_play');
  };

  return <section ref={heroRef} className="relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20 backdrop-blur-3xl"></div>
      <div className="relative container mx-auto px-6 py-20">
        {/* Header with Logo and Auth Button */}
        <div className="flex justify-between items-center mb-12">
          <div className="flex items-center object-fill">
            <img src="/lovable-uploads/817142a8-55be-4fdd-b13a-94c96ac0e430.png" alt="AuthorityRank" className="h-12 w-auto" />
          </div>
          <AuthButton />
        </div>
        
        {/* Large Logo Display */}
        <div className="text-center mb-8">
          <img src="/lovable-uploads/817142a8-55be-4fdd-b13a-94c96ac0e430.png" alt="AuthorityRank" className="h-32 md:h-40 w-auto mx-auto object-fill" />
        </div>
        
        <div className="text-center max-w-5xl mx-auto">
          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
            <span className="bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">
              Your Authority.<br />
              Your SEO Rank.<br />
              Our Business.
            </span>
          </h1>

          {/* AEO/GEO Message with lighting trigger */}
          <div ref={aeoGeoRef} className="mb-6">
            <p className="text-2xl md:text-3xl font-bold text-white">
              <span className="text-red-400 line-through">Hello SEO</span>{' '}
              <span className="text-blue-400">Hello AEO + GEO</span>
            </p>
            <p className="text-lg text-gray-300 mt-2">The Future of Search is Here</p>
          </div>

          {/* Demo Access Button with lighting effects */}
          <div className="mb-8">
            <Link to="/dashboard">
              <Button 
                ref={ctaRef}
                onMouseEnter={handleCtaHover}
                onClick={() => triggerLighting('conversion_event')}
                className="bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white font-semibold px-6 py-3 text-lg mb-4 transform transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-green-500/25"
              >
                🚀 Start Free Trial
              </Button>
            </Link>
            <p className="text-gray-400 text-lg mt-2">
              NO CREDIT CARD REQUIRED
            </p>
            
            {/* Demo Video with lighting sync */}
            <div className="mt-6">
              <button 
                onClick={handleDemoPlay}
                className="inline-flex items-center gap-2 text-blue-400 hover:text-blue-300 transition-colors"
              >
                <div className="w-12 h-12 bg-blue-500/20 rounded-full flex items-center justify-center border border-blue-400/30">
                  <svg className="w-5 h-5 ml-1" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z"/>
                  </svg>
                </div>
                Watch 2-Minute Demo
              </button>
            </div>
          </div>
          
          <p className="text-xl md:text-2xl text-gray-300 mb-12 max-w-4xl mx-auto leading-relaxed">
            Build Authority.
            Own Trends Instantly.
            Boost SEO Rankings.
            Automatically!
          </p>

          {/* Pain Points Section */}
          <div className="mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-8">
              <span className="bg-gradient-to-r from-red-400 to-orange-400 bg-clip-text text-transparent">
                The Problems You Face Daily:
              </span>
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
              {painPoints.map((pain, index) => {
              const IconComponent = pain.icon;
              return <div key={index} className="bg-white/5 backdrop-blur-md rounded-lg p-6 border border-white/10 text-left h-full flex flex-col">
                    <div className="flex items-center space-x-3 mb-4 h-12">
                      <IconComponent className="w-6 h-6 text-red-400 flex-shrink-0" />
                      <h3 className="text-lg font-semibold text-white">{pain.title}</h3>
                    </div>
                    <p className="text-gray-300 text-sm leading-relaxed flex-1">{pain.description}</p>
                  </div>;
            })}
            </div>
          </div>

          {/* Authority Acceleration Method Section */}
          <div className="mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-8">
              <span className="bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">
                The Authority Acceleration Method:
              </span>
            </h2>
            <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
              <div className="bg-white/5 backdrop-blur-md rounded-lg p-6 border border-white/10 text-left">
                <h3 className="text-xl font-semibold text-white mb-4">🎯 Instant Trend Ownership</h3>
                <p className="text-gray-300 leading-relaxed">
                  While competitors research topics, you're already publishing expert content on viral trends - the moment they peak.
                </p>
              </div>
              <div className="bg-white/5 backdrop-blur-md rounded-lg p-6 border border-white/10 text-left">
                <h3 className="text-xl font-semibold text-white mb-4">⚡ Speed-to-Market Dominance</h3>
                <p className="text-gray-300 leading-relaxed">
                  Transform trending YouTube insights into your branded authority content in minutes, not days.
                </p>
              </div>
              <div className="bg-white/5 backdrop-blur-md rounded-lg p-6 border border-white/10 text-left">
                <h3 className="text-xl font-semibold text-white mb-4">🚀 Validated Content Strategy</h3>
                <p className="text-gray-300 leading-relaxed">
                  Every piece is based on proven audience demand - no guesswork, guaranteed engagement.
                </p>
              </div>
            </div>
          </div>

          {/* How The Magic Works - New Animated Process Flow */}
          <div className="mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-12">
              <span className="bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">How The Magic Works</span>
            </h2>
            
            <div className="relative max-w-6xl mx-auto">
              {/* SVG Flow Animation */}
              <div className="hidden md:block absolute inset-0 pointer-events-none">
                <svg className="w-full h-full" viewBox="0 0 800 200" fill="none">
                  {/* Animated flow line */}
                  <path d="M 150 100 Q 275 50 400 100 Q 525 150 650 100" stroke="url(#flowGradient)" strokeWidth="3" fill="none" strokeDasharray="10,5" className="animate-[dash_3s_linear_infinite]" />
                  {/* Gradient definition */}
                  <defs>
                    <linearGradient id="flowGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#10B981" />
                      <stop offset="50%" stopColor="#3B82F6" />
                      <stop offset="100%" stopColor="#8B5CF6" />
                    </linearGradient>
                    <style>
                      {`
                        @keyframes dash {
                          to {
                            stroke-dashoffset: -30;
                          }
                        }
                      `}
                    </style>
                  </defs>
                </svg>
              </div>

              {/* Process Steps */}
              <div className="grid md:grid-cols-4 gap-8 relative z-10 items-stretch">
                {processSteps.map((step, index) => <div key={index} className="text-center flex flex-col">
                    {/* Step Number Circle */}
                    <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-r from-green-500 to-blue-500 rounded-full flex items-center justify-center text-white font-bold text-xl border-4 border-white/20 shadow-lg">
                      {index + 1}
                    </div>
                    
                    {/* Step Content */}
                    <div className="bg-white/5 backdrop-blur-md rounded-lg p-6 border border-white/10 flex-1 flex flex-col">
                      <h3 className="text-lg font-semibold text-white mb-3">
                        {step.title}
                      </h3>
                      <p className="text-gray-300 text-sm leading-relaxed flex-1">
                        {step.description}
                      </p>
                    </div>
                  </div>)}
              </div>

              {/* Mobile flow indicators */}
              <div className="md:hidden flex justify-center mt-6 space-x-2">
                {processSteps.map((_, index) => <div key={index} className="flex items-center">
                    <div className="w-3 h-3 bg-gradient-to-r from-green-500 to-blue-500 rounded-full"></div>
                    {index < processSteps.length - 1 && <div className="w-8 h-0.5 bg-gradient-to-r from-green-500 to-blue-500 mx-2"></div>}
                  </div>)}
              </div>
            </div>

            <p className="text-lg text-green-400 font-semibold mt-8">💡 100% Automated - Your Blog Updates Itself</p>
          </div>

          {/* Key Benefits */}
          <div className="grid md:grid-cols-2 gap-4 max-w-4xl mx-auto mb-12">
            {benefits.map((benefit, index) => <div key={index} className="flex items-center space-x-3 bg-white/5 backdrop-blur-md rounded-lg p-4 border border-white/10">
                <Check className="w-6 h-6 text-green-400 flex-shrink-0" />
                <span className="text-white text-left">{benefit}</span>
              </div>)}
          </div>
        </div>
      </div>
    </section>;
};
export default HeroSection;
