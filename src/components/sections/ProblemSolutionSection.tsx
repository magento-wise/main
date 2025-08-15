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
    <section className="py-20 bg-black/20">
      <div className="container mx-auto px-6">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            The Search Revolution is Here
          </h2>
          <p className="text-xl text-gray-300 max-w-4xl mx-auto">
            ChatGPT, Claude, Perplexity, and generative AI engines are changing everything. The old SEO playbook is dead.
          </p>
        </div>

        {/* Old vs New Comparison */}
        <div className="grid lg:grid-cols-2 gap-8 max-w-6xl mx-auto">
          {/* Old Way - Red Theme */}
          <Card className="bg-red-900/20 border-red-500/30 backdrop-blur-md">
            <CardHeader>
              <CardTitle className="text-2xl font-bold text-red-400 flex items-center gap-3">
                <X className="w-8 h-8" />
                OLD SEO WAY
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {oldWayItems.map((item, index) => (
                <div key={index} className="flex items-start gap-3">
                  <X className="w-5 h-5 text-red-400 mt-1 flex-shrink-0" />
                  <span className="text-gray-300">{item}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* New Way - Green Theme */}
          <Card className="bg-green-900/20 border-green-500/30 backdrop-blur-md">
            <CardHeader>
              <CardTitle className="text-2xl font-bold text-green-400 flex items-center gap-3">
                <Check className="w-8 h-8" />
                AEO + GEO WITH AUTHORITYRANK
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {newWayItems.map((item, index) => (
                <div key={index} className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-green-400 mt-1 flex-shrink-0" />
                  <span className="text-gray-300">{item}</span>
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