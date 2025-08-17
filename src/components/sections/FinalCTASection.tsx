import React from 'react';
import { Button } from '@/components/ui/button';
import { ArrowRight, Play } from 'lucide-react';
import { Link } from 'react-router-dom';

const FinalCTASection = () => {
  return (
    <section className="py-24 bg-black/30">
      <div className="container mx-auto px-6">
        <div className="text-center max-w-6xl mx-auto">
          {/* Header */}
          <h2 className="text-4xl md:text-7xl font-bold text-white mb-8">
            Ready to Build Your <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">Digital Authority?</span>
          </h2>

          {/* Sub-text */}
          <p className="text-xl md:text-2xl text-gray-300 mb-16 leading-relaxed max-w-5xl mx-auto">
            While your competitors struggle with outdated SEO tactics, you'll dominate with AI-optimized content that actually gets found and referenced by generative AI systems.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-8 justify-center items-center mb-12">
            <Link to="/dashboard">
              <Button 
                size="lg"
                className="btn-primary text-white font-semibold px-12 py-6 text-xl rounded-2xl"
              >
                Start Your 14-Day Free Trial
                <ArrowRight className="ml-2 w-6 h-6" />
              </Button>
            </Link>
            
            <Button 
              variant="outline"
              size="lg"
              className="btn-glass text-blue-300 border-blue-300/30 hover:text-white px-12 py-6 text-xl rounded-2xl"
            >
              <Play className="mr-2 w-6 h-6" />
              Watch Demo
            </Button>
          </div>

          {/* Final Trust Signal */}
          <p className="text-gray-300 text-lg">
            No credit card required • Setup takes 5 minutes • Cancel anytime
          </p>
        </div>
      </div>
    </section>
  );
};

export default FinalCTASection;