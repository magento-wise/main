
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Youtube, Brain, FileText, Globe, TrendingUp, Check } from 'lucide-react';
import AuthButton from '@/components/AuthButton';

const HeroSection = () => {
  const benefits = [
    "Zero manual work - fully automated content pipeline",
    "Latest industry insights from leading YouTube channels",
    "Published directly to your website's blog section",
    "Boost SEO rankings & ChatGPT/AI search visibility"
  ];

  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20 backdrop-blur-3xl"></div>
      <div className="relative container mx-auto px-6 py-20">
        {/* Add Auth Button to Header */}
        <div className="flex justify-end mb-6">
          <AuthButton />
        </div>
        
        <div className="text-center max-w-5xl mx-auto">
          <Badge className="mb-6 bg-green-500/20 text-green-400 border-green-500/30 px-4 py-2 text-lg font-semibold animate-pulse">
            ✨ NO CREDIT CARD REQUIRED
          </Badge>
          
          {/* Demo Access Button */}
          <div className="mb-6">
            <a href="/dashboard">
              <Button className="bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white font-semibold px-6 py-3 text-lg mb-4">
                🎯 View Demo Dashboard
              </Button>
            </a>
            <p className="text-sm text-gray-400">See the admin interface in action</p>
          </div>

          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
            <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              Dominate Search Results
            </span>
            <br />
            & Build Authority with{' '}
            <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              AI-Powered Content
            </span>
          </h1>
          
          <p className="text-xl md:text-2xl text-gray-300 mb-8 max-w-4xl mx-auto leading-relaxed">
            Automatically publish expert content to your blog, boost SEO rankings, and become the go-to authority - even in ChatGPT results
          </p>

          {/* Animated Process Flow */}
          <div className="mb-12">
            <div className="flex flex-col md:flex-row items-center justify-center space-y-4 md:space-y-0 md:space-x-6 mb-6">
              <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-md rounded-full px-6 py-3 border border-white/20">
                <Youtube className="w-6 h-6 text-red-400" />
                <span className="text-white font-medium">YouTube</span>
              </div>
              <div className="hidden md:block text-white text-2xl">→</div>
              <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-md rounded-full px-6 py-3 border border-white/20">
                <Brain className="w-6 h-6 text-purple-400" />
                <span className="text-white font-medium">AI Analysis</span>
              </div>
              <div className="hidden md:block text-white text-2xl">→</div>
              <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-md rounded-full px-6 py-3 border border-white/20">
                <FileText className="w-6 h-6 text-blue-400" />
                <span className="text-white font-medium">Content Creation</span>
              </div>
              <div className="hidden md:block text-white text-2xl">→</div>
              <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-md rounded-full px-6 py-3 border border-white/20">
                <Globe className="w-6 h-6 text-green-400" />
                <span className="text-white font-medium">WordPress Blog</span>
              </div>
              <div className="hidden md:block text-white text-2xl">→</div>
              <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-md rounded-full px-6 py-3 border border-white/20">
                <TrendingUp className="w-6 h-6 text-yellow-400" />
                <span className="text-white font-medium">Search Domination</span>
              </div>
            </div>
            <p className="text-lg text-green-400 font-semibold">💡 100% Automated - Your Blog Updates Itself</p>
          </div>

          {/* Key Benefits */}
          <div className="grid md:grid-cols-2 gap-4 max-w-4xl mx-auto mb-12">
            {benefits.map((benefit, index) => (
              <div key={index} className="flex items-center space-x-3 bg-white/5 backdrop-blur-md rounded-lg p-4 border border-white/10">
                <Check className="w-6 h-6 text-green-400 flex-shrink-0" />
                <span className="text-white text-left">{benefit}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
