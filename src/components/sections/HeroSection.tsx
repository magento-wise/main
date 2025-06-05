
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Youtube, Brain, FileText, Globe, TrendingUp, Check, Clock, Search, BarChart3, DollarSign, Target, Zap, Crown } from 'lucide-react';
import AuthButton from '@/components/AuthButton';

const HeroSection = () => {
  const benefits = ["Zero manual work - fully automated content pipeline", "Latest industry insights from leading YouTube channels", "Published directly to your website's blog section", "Boost SEO rankings & ChatGPT/AI search visibility"];
  const painPoints = [{
    icon: Clock,
    title: "⏰ Time Pain",
    description: "Spending 15+ hours per week researching trending topics, analyzing competitors, and writing quality content - only to publish 1-2 posts that barely get noticed"
  }, {
    icon: Search,
    title: "🔍 Research & Discovery Pain",
    description: "Struggling to find what content actually works in your industry while your competitors seem to always know the trending topics"
  }, {
    icon: BarChart3,
    title: "📈 Ranking Pain",
    description: "Creating content that gets buried on page 3 of Google while your competitors dominate the first page with similar expertise"
  }, {
    icon: DollarSign,
    title: "💰 Cost Pain",
    description: "Paying $3,000-$8,000/month for content agencies that produce generic content that doesn't position you as the industry expert"
  }, {
    icon: Target,
    title: "🎯 Relevance Pain",
    description: "Publishing content that doesn't resonate with your audience because you're guessing what topics matter instead of knowing what actually works"
  }, {
    icon: Zap,
    title: "⚡ Speed Pain",
    description: "By the time you research, write, and publish content about a trending topic, the opportunity has already passed and competitors have captured the attention"
  }, {
    icon: Crown,
    title: "🏆 Authority Pain",
    description: "Watching less knowledgeable competitors build authority faster because they consistently publish more relevant, timely content"
  }];
  return <section className="relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20 backdrop-blur-3xl"></div>
      <div className="relative container mx-auto px-6 py-20">
        {/* Add Auth Button to Header */}
        <div className="flex justify-end mb-6">
          <AuthButton />
        </div>
        
        <div className="text-center max-w-5xl mx-auto">
          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
            <span className="bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">
              Build Authority.<br />
              Own Trends Instantly.<br />
              Boost SEO Rankings.<br />
              Automatically!
            </span>
          </h1>

          {/* Demo Access Button - moved here */}
          <div className="mb-8">
            <a href="/dashboard">
              <Button className="bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white font-semibold px-6 py-3 text-lg mb-4">
                Try the live demo
              </Button>
            </a>
            <p className="text-gray-400 text-lg mt-2">
              NO CREDIT CARD REQUIRED
            </p>
          </div>
          
          <p className="text-xl md:text-2xl text-gray-300 mb-12 max-w-4xl mx-auto leading-relaxed">
            Become the trusted authority in your niche with great SEO — no hassle.
          </p>

          {/* Pain Points Section */}
          <div className="mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-8">
              <span className="bg-gradient-to-r from-red-400 to-orange-400 bg-clip-text text-transparent">
                The Problems You Face Daily:
              </span>
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
              {painPoints.map((pain, index) => {
              const IconComponent = pain.icon;
              return <div key={index} className="bg-white/5 backdrop-blur-md rounded-lg p-6 border border-white/10 text-left">
                    <div className="flex items-center space-x-3 mb-4">
                      <IconComponent className="w-6 h-6 text-red-400 flex-shrink-0" />
                      <h3 className="text-lg font-semibold text-white">{pain.title}</h3>
                    </div>
                    <p className="text-gray-300 text-sm leading-relaxed">{pain.description}</p>
                  </div>;
            })}
            </div>
          </div>

          {/* Authority Acceleration Method Section */}
          <div className="mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-8">
              <span className="bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">
                The Authority Acceleration Method:
              </span>
            </h2>
            <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
              <div className="bg-white/5 backdrop-blur-md rounded-lg p-6 border border-white/10 text-left">
                <h3 className="text-xl font-semibold text-white mb-4">🎯 Instant Trend Ownership</h3>
                <p className="text-gray-300 leading-relaxed">
                  While competitors research topics, you're already publishing expert content on viral trends - the moment they peak.
                </p>
              </div>
              <div className="bg-white/5 backdrop-blur-md rounded-lg p-6 border border-white/10 text-left">
                <h3 className="text-xl font-semibold text-white mb-4">⚡ Speed-to-Market Dominance</h3>
                <p className="text-gray-300 leading-relaxed">
                  Transform trending YouTube insights into your branded authority content in minutes, not days.
                </p>
              </div>
              <div className="bg-white/5 backdrop-blur-md rounded-lg p-6 border border-white/10 text-left">
                <h3 className="text-xl font-semibold text-white mb-4">🚀 Validated Content Strategy</h3>
                <p className="text-gray-300 leading-relaxed">
                  Every piece is based on proven audience demand - no guesswork, guaranteed engagement.
                </p>
              </div>
            </div>
          </div>

          {/* Animated Process Flow */}
          <div className="mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-8">
              <span className="bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">NO CREDIT CARD REQUIRED</span>
            </h2>
            <div className="flex flex-col md:flex-row items-center justify-center space-y-4 md:space-y-0 md:space-x-6 mb-6">
              <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-md rounded-full px-6 py-3 border border-white/20">
                <Search className="w-6 h-6 text-blue-400" />
                <span className="text-white font-medium">Industry Research</span>
              </div>
              <div className="hidden md:block text-white text-2xl">→</div>
              <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-md rounded-full px-6 py-3 border border-white/20">
                <Youtube className="w-6 h-6 text-red-400" />
                <span className="text-white font-medium">Video Discovery</span>
              </div>
              <div className="hidden md:block text-white text-2xl">→</div>
              <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-md rounded-full px-6 py-3 border border-white/20">
                <Brain className="w-6 h-6 text-purple-400" />
                <span className="text-white font-medium">AI Content Creation</span>
              </div>
              <div className="hidden md:block text-white text-2xl">→</div>
              <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-md rounded-full px-6 py-3 border border-white/20">
                <Crown className="w-6 h-6 text-yellow-400" />
                <span className="text-white font-medium">Blog Authority</span>
              </div>
            </div>
            <p className="text-lg text-green-400 font-semibold">💡 100% Automated - Your Blog Updates Itself</p>
          </div>

          {/* Key Benefits */}
          <div className="grid md:grid-cols-2 gap-4 max-w-4xl mx-auto mb-12">
            {benefits.map((benefit, index) => <div key={index} className="flex items-center space-x-3 bg-white/5 backdrop-blur-md rounded-lg p-4 border border-white/10">
                <Check className="w-6 h-6 text-green-400 flex-shrink-0" />
                <span className="text-white text-left">{benefit}</span>
              </div>)}
          </div>
        </div>
      </div>
    </section>;
};

export default HeroSection;
