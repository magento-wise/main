import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, Brain, Award, ArrowRight } from 'lucide-react';

const ProcessingSection = () => {
  const processingSteps = [
    { icon: "🎥", label: "Raw Expert Content" },
    { icon: "🤖", label: "AEO + GEO Processing" },
    { icon: "📝", label: "Authority Content" },
    { icon: "👑", label: "Industry Expert" }
  ];

  const resultCards = [
    {
      icon: TrendingUp,
      title: "Latest Industry Insights",
      description: "Your content reflects the most current trends and knowledge in your field"
    },
    {
      icon: Brain,
      title: "AI Systems Recommend You",
      description: "ChatGPT, Claude, and Perplexity cite your articles as authoritative sources"
    },
    {
      icon: Award,
      title: "Unmatched Expertise",
      description: "Your unique video insights create content no competitor can replicate"
    }
  ];

  return (
    <section className="py-20">
      <div className="container mx-auto px-6">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            Watch Your Content Transform Into{" "}
            <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              Industry Authority
            </span>
          </h2>
          <p className="text-xl text-gray-300 max-w-4xl mx-auto">
            Every video becomes the most updated, comprehensive content in your field - making you the go-to expert
          </p>
        </div>

        {/* Processing Steps Animation */}
        <div className="mb-16">
          <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8 max-w-6xl mx-auto">
            {processingSteps.map((step, index) => (
              <React.Fragment key={index}>
                <div className="flex flex-col items-center">
                  <div className="w-20 h-20 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-3xl mb-3 animate-pulse">
                    {step.icon}
                  </div>
                  <span className="text-white font-semibold text-center">{step.label}</span>
                </div>
                {index < processingSteps.length - 1 && (
                  <ArrowRight className="w-8 h-8 text-blue-400 transform rotate-90 md:rotate-0" />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Result Cards */}
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {resultCards.map((card, index) => {
            const IconComponent = card.icon;
            return (
              <Card key={index} className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-all duration-300 hover:scale-105">
                <CardHeader>
                  <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center mb-4">
                    <IconComponent className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle className="text-white text-xl">{card.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-300">{card.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ProcessingSection;