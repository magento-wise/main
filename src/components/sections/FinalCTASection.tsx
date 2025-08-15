import React from 'react';
import { Button } from '@/components/ui/button';
import { ArrowRight, Play } from 'lucide-react';
import { Link } from 'react-router-dom';

const FinalCTASection = () => {
  return (
    <section className="py-20 bg-black/20">
      <div className="container mx-auto px-6">
        <div className="text-center max-w-4xl mx-auto">
          {/* Header */}
          <h2 className="text-4xl md:text-6xl font-bold text-white mb-6">
            Ready to Build Your <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">Digital Authority?</span>
          </h2>

          {/* Sub-text */}
          <p className="text-xl md:text-2xl text-gray-300 mb-12 leading-relaxed">
            While your competitors struggle with outdated SEO tactics, you'll dominate with AI-optimized content that actually gets found and referenced by generative AI systems.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-8">
            <Link to="/dashboard">
              <Button 
                size="lg"
                className="bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white font-semibold px-8 py-4 text-xl transform transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-green-500/25"
              >
                Start Your 14-Day Free Trial
                <ArrowRight className="ml-2 w-6 h-6" />
              </Button>
            </Link>
            
            <Button 
              variant="outline"
              size="lg"
              className="border-blue-400 text-blue-400 hover:bg-blue-400/10 px-8 py-4 text-xl"
            >
              <Play className="mr-2 w-6 h-6" />
              Watch Demo
            </Button>
          </div>

          {/* Final Trust Signal */}
          <p className="text-gray-400 text-lg">
            No credit card required • Setup takes 5 minutes • Cancel anytime
          </p>
        </div>
      </div>
    </section>
  );
};

export default FinalCTASection;