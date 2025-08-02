import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Globe, TrendingUp, Zap, Target, Shield, Bot } from 'lucide-react';

const FeaturesSection = () => {
  const features = [
    {
      icon: Target,
      title: "🎯 Real-Time Trend Capture",
      description: "Instantly identifies and transforms viral content into your expert authority"
    },
    {
      icon: Zap,
      title: "⚡ Lightning Content Pipeline",
      description: "From YouTube trend to published blog post in under 10 minutes"
    },
    {
      icon: Target,
      title: "🎯 Strategic Channel Selection",
      description: "Choose the top YouTube authorities in your niche - we handle the rest automatically"
    },
    {
      icon: Zap,
      title: "⚡ Smart Source Curation",
      description: "You pick the leading voices, our AI transforms their insights into your authority content"
    },
    {
      icon: Globe,
      title: "Direct Blog Publishing",
      description: "Seamlessly integrates with WordPress blog"
    },
    {
      icon: TrendingUp,
      title: "Search Engine Domination",
      description: "Boosts SEO rankings and ChatGPT visibility"
    },
    {
      icon: Zap,
      title: "Latest Industry Intelligence",
      description: "Always presenting cutting-edge insights"
    },
    {
      icon: Target,
      title: "Zero-Effort Authority Building",
      description: "Become the go-to expert automatically"
    },
    {
      icon: Bot,
      title: "AI Content Engine",
      description: "Advanced ML with plagiarism-free generation"
    },
    {
      icon: Shield,
      title: "Brand Integration",
      description: "Matches your website design perfectly"
    }
  ];

  return (
    <section className="py-20 bg-black/20">
      <div className="container mx-auto px-6">
        <h2 className="text-4xl md:text-5xl font-bold text-center text-white mb-16">
          Powerful Features That <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">Drive Results</span>
        </h2>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <Card key={index} className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-all duration-300 hover:scale-105">
              <CardHeader>
                <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-white" />
                </div>
                <CardTitle className="text-white text-xl">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-gray-300 text-base">{feature.description}</CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
