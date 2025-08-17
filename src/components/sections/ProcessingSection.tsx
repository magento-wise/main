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
    <section className="py-24 bg-black/10">
      <div className="container mx-auto px-6">
        {/* Section Header */}
        <div className="text-center mb-20">
          <h2 className="text-4xl md:text-6xl font-bold text-white mb-8">
            Watch Your Content Transform Into{" "}
            <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              Industry Authority
            </span>
          </h2>
          <p className="text-xl md:text-2xl text-gray-300 max-w-4xl mx-auto leading-relaxed">
            Every video becomes the most updated, comprehensive content in your field - making you the go-to expert
          </p>
        </div>

        {/* Processing Steps Animation */}
        <div className="mb-20">
          <div className="flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-12 max-w-7xl mx-auto">
            {processingSteps.map((step, index) => (
              <React.Fragment key={index}>
                <div className="glass-card glass-card-hover p-8 text-center rounded-2xl min-w-[200px]">
                  <div className="w-24 h-24 bg-gradient-to-r from-blue-500 to-purple-500 rounded-3xl flex items-center justify-center text-4xl mb-6 mx-auto">
                    {step.icon}
                  </div>
                  <span className="text-white font-semibold text-lg">{step.label}</span>
                </div>
                {index < processingSteps.length - 1 && (
                  <ArrowRight className="w-8 h-8 text-blue-400 transform rotate-90 lg:rotate-0" />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Result Cards */}
        <div className="grid md:grid-cols-3 gap-8 max-w-7xl mx-auto">
          {resultCards.map((card, index) => {
            const IconComponent = card.icon;
            return (
              <Card key={index} className="glass-card glass-card-hover p-8 rounded-2xl">
                <CardHeader className="pb-6">
                  <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center mb-6">
                    <IconComponent className="w-8 h-8 text-white" />
                  </div>
                  <CardTitle className="text-white text-2xl font-bold">{card.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-300 text-lg leading-relaxed">{card.description}</p>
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