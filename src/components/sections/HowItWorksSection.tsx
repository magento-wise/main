import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Youtube, Bot, TrendingUp } from 'lucide-react';

const HowItWorksSection = () => {
  const steps = [
    {
      number: "1",
      icon: Youtube,
      title: "CONNECT YOUTUBE",
      description: "Link your YouTube channel or paste individual video URLs. Our AI extracts every valuable insight."
    },
    {
      number: "2", 
      icon: Bot,
      title: "AI TRANSFORMS",
      description: "Advanced AI converts your spoken expertise into structured, comprehensive articles that answer real questions."
    },
    {
      number: "3",
      icon: TrendingUp,
      title: "AUTHORITY GROWS",
      description: "Auto-publish to WordPress, track performance, and watch as AI systems recognize you as the expert."
    }
  ];

  return (
    <section className="py-24 bg-black/20">
      <div className="container mx-auto px-6">
        {/* Section Header */}
        <div className="text-center mb-20">
          <h2 className="text-4xl md:text-6xl font-bold text-white mb-8">
            Your YouTube Expertise → <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">AI-Optimized Authority</span>
          </h2>
          <p className="text-xl md:text-2xl text-gray-300 max-w-4xl mx-auto leading-relaxed">
            No writing. No editing. Just connect your channel and watch your digital authority grow.
          </p>
        </div>

        {/* Three Steps */}
        <div className="grid md:grid-cols-3 gap-12 max-w-7xl mx-auto">
          {steps.map((step, index) => {
            const IconComponent = step.icon;
            return (
              <Card key={index} className="glass-card glass-card-hover p-8 rounded-2xl relative">
                <CardHeader className="text-center pb-6">
                  {/* Step Number */}
                  <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold text-xl shadow-lg">
                    {step.number}
                  </div>
                  
                  {/* Icon */}
                  <div className="w-20 h-20 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center mx-auto mb-6 mt-8">
                    <IconComponent className="w-10 h-10 text-white" />
                  </div>
                  
                  <CardTitle className="text-white text-2xl font-bold">{step.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-300 text-center text-lg leading-relaxed">{step.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;