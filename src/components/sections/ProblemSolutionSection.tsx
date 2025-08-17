import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { X, Check } from 'lucide-react';

const ProblemSolutionSection = () => {
  const oldWayItems = [
    "Keywords stuffing and backlink hunting",
    "Thin content optimized for search crawlers",
    "Manual writing = slow, expensive, inconsistent",
    "Competing with millions of similar articles",
    "Generative AI engines ignore your content completely"
  ];

  const newWayItems = [
    "Comprehensive answers that AI systems love",
    "Expert knowledge from your YouTube content",
    "Fully automated = consistent authority building",
    "Unique insights no competitor can replicate",
    "Optimized for ChatGPT, Claude, Perplexity, and all generative engines"
  ];

  return (
    <section className="py-24 relative">
      <div className="container mx-auto px-6">
        {/* Section Header */}
        <div className="text-center mb-20">
          <h2 className="text-4xl md:text-6xl font-bold text-white mb-6">
            The Search Revolution is Here
          </h2>
          <p className="text-xl md:text-2xl text-gray-300 max-w-4xl mx-auto leading-relaxed">
            ChatGPT, Claude, Perplexity, and generative AI engines are changing everything. The old SEO playbook is dead.
          </p>
        </div>

        {/* Old vs New Comparison */}
        <div className="grid lg:grid-cols-2 gap-12 max-w-7xl mx-auto">
          {/* Old Way - Red Theme */}
          <Card className="glass-card glass-card-hover bg-red-900/10 border-red-500/20 rounded-2xl p-8">
            <CardHeader className="pb-6">
              <CardTitle className="text-3xl font-bold text-red-400 flex items-center gap-4">
                <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center">
                  <X className="w-6 h-6" />
                </div>
                OLD SEO WAY
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {oldWayItems.map((item, index) => (
                <div key={index} className="flex items-start gap-4">
                  <X className="w-5 h-5 text-red-400 mt-1 flex-shrink-0" />
                  <span className="text-gray-300 text-lg leading-relaxed">{item}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* New Way - Green Theme */}
          <Card className="glass-card glass-card-hover bg-green-900/10 border-green-500/20 rounded-2xl p-8">
            <CardHeader className="pb-6">
              <CardTitle className="text-3xl font-bold text-green-400 flex items-center gap-4">
                <div className="w-12 h-12 bg-green-500/20 rounded-full flex items-center justify-center">
                  <Check className="w-6 h-6" />
                </div>
                AEO + GEO WITH AUTHORITYRANK
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {newWayItems.map((item, index) => (
                <div key={index} className="flex items-start gap-4">
                  <Check className="w-5 h-5 text-green-400 mt-1 flex-shrink-0" />
                  <span className="text-gray-300 text-lg leading-relaxed">{item}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
};

export default ProblemSolutionSection;