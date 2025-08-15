import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Target, Zap, Image, Calendar, Repeat, BarChart3 } from 'lucide-react';

const FeaturesSection = () => {
  const features = [
    {
      icon: Target,
      title: "🎯 AEO + GEO Optimized",
      description: "Content that ranks on Google AND gets featured by ChatGPT, Claude, and Perplexity"
    },
    {
      icon: Zap,
      title: "⚡ Multi-Channel Support",
      description: "Connect unlimited YouTube channels and manage all your content sources"
    },
    {
      icon: Image,
      title: "🎨 AI-Generated Images",
      description: "Professional featured images created automatically for every article"
    },
    {
      icon: Calendar,
      title: "📅 Smart Scheduling",
      description: "Choose your publishing frequency: 5, 10, 20, or 50+ posts per month"
    },
    {
      icon: Repeat,
      title: "🔄 Auto-Publishing",
      description: "Direct WordPress integration - your blog updates itself completely hands-free"
    },
    {
      icon: BarChart3,
      title: "📊 Performance Analytics",
      description: "Track your growing authority with detailed SEO and engagement metrics"
    }
  ];

  return (
    <section className="py-20">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            Built for the <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">AEO + GEO Era</span>
          </h2>
          <p className="text-xl text-gray-300 max-w-4xl mx-auto">
            Everything you need to dominate answer engines and generative AI systems
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {features.map((feature, index) => (
            <Card key={index} className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-all duration-300 hover:scale-105">
              <CardHeader>
                <div className="w-12 h-12 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-white" />
                </div>
                <CardTitle className="text-white text-xl">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-300 text-base">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
