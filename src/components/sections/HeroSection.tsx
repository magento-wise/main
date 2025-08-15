import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Check, Play, ArrowRight } from 'lucide-react';
import AuthButton from '@/components/AuthButton';
import { useSmartLightingContext } from '@/components/SmartLightingProvider';
const HeroSection = () => {
  const { triggerLighting } = useSmartLightingContext();
  const heroRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const aeoGeoRef = useRef<HTMLDivElement>(null);

  const trustSignals = [
    "Free 14-day trial",
    "No credit card required", 
    "Setup in 5 minutes"
  ];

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

  return (
    <section ref={heroRef} className="relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20 backdrop-blur-3xl"></div>
      <div className="relative container mx-auto px-6 py-20">
        {/* Header with Logo and Auth Button */}
        <div className="flex justify-between items-center mb-12">
          <div className="flex items-center">
            <div className="text-2xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
              AR
            </div>
          </div>
          <AuthButton />
        </div>
        
        <div className="text-center max-w-6xl mx-auto">
          {/* Main Headlines */}
          <div ref={aeoGeoRef} className="mb-8">
            <h1 className="text-6xl md:text-8xl font-bold mb-4 leading-tight">
              <span className="text-blue-400">Hello AEO + GEO</span>
              <br />
              <span className="text-red-400 line-through opacity-75">Bye bye SEO</span>
            </h1>
          </div>

          {/* Sub-headline */}
          <h2 className="text-2xl md:text-3xl font-semibold text-white mb-8 max-w-4xl mx-auto leading-relaxed">
            Transform Your YouTube Expertise Into AI-Powered Authority Content
            That Dominates ChatGPT, Claude, and the Entire Generative Search Landscape
          </h2>

          {/* Value Proposition */}
          <p className="text-xl text-gray-300 mb-12 max-w-5xl mx-auto leading-relaxed">
            While everyone's stuck playing yesterday's SEO game, smart businesses are winning with Answer Engine Optimization + Generative Engine Optimization. Your YouTube videos become comprehensive, AI-optimized articles that establish you as THE expert in your field.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-8">
            <Link to="/dashboard">
              <Button 
                ref={ctaRef}
                onMouseEnter={handleCtaHover}
                onClick={() => triggerLighting('conversion_event')}
                size="lg"
                className="bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white font-semibold px-8 py-4 text-lg transform transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-green-500/25"
              >
                Start Building Authority Now
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
            
            <Button 
              variant="outline"
              size="lg"
              onClick={handleDemoPlay}
              className="border-blue-400 text-blue-400 hover:bg-blue-400/10 px-8 py-4 text-lg"
            >
              <Play className="mr-2 w-5 h-5" />
              Watch 3-Minute Demo
            </Button>
          </div>

          {/* Trust Signals */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center text-gray-400">
            {trustSignals.map((signal, index) => (
              <div key={index} className="flex items-center gap-2">
                <Check className="w-4 h-4 text-green-400" />
                <span>{signal}</span>
                {index < trustSignals.length - 1 && <span className="hidden sm:block mx-2">•</span>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
export default HeroSection;
