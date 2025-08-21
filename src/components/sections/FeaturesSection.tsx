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
    <section className="py-24">
      <div className="container mx-auto px-6">
        <div className="text-center mb-20">
          <h2 className="text-4xl md:text-6xl font-bold text-white mb-8">
            Built for the <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">AEO + GEO Era</span>
          </h2>
          <p className="text-xl md:text-2xl text-gray-300 max-w-4xl mx-auto leading-relaxed">
            Everything you need to dominate answer engines and generative AI systems
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
          {features.map((feature, index) => (
            <Card key={index} className="glass-card glass-card-hover p-8 rounded-2xl">
              <CardHeader className="pb-6">
                <div className="w-16 h-16 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-2xl flex items-center justify-center mb-6">
                  <feature.icon className="w-8 h-8 text-white" />
                </div>
                <CardTitle className="text-white text-2xl font-bold">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-300 text-lg leading-relaxed">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
