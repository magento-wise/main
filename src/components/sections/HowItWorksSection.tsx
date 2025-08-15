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
    <section className="py-20 bg-black/20">
      <div className="container mx-auto px-6">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            Your YouTube Expertise → <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">AI-Optimized Authority</span>
          </h2>
          <p className="text-xl text-gray-300 max-w-4xl mx-auto">
            No writing. No editing. Just connect your channel and watch your digital authority grow.
          </p>
        </div>

        {/* Three Steps */}
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {steps.map((step, index) => {
            const IconComponent = step.icon;
            return (
              <Card key={index} className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-all duration-300 relative">
                <CardHeader className="text-center">
                  {/* Step Number */}
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold text-lg">
                    {step.number}
                  </div>
                  
                  {/* Icon */}
                  <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center mx-auto mb-4 mt-6">
                    <IconComponent className="w-8 h-8 text-white" />
                  </div>
                  
                  <CardTitle className="text-white text-xl font-bold">{step.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-300 text-center leading-relaxed">{step.description}</p>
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