

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Youtube, Brain, FileText, Globe, TrendingUp, Check, Clock, Search, BarChart3, DollarSign, Target, Zap, Crown } from 'lucide-react';
import AuthButton from '@/components/AuthButton';

const HeroSection = () => {
  const benefits = [
    "Zero manual work - fully automated content pipeline",
    "Latest industry insights from leading YouTube channels",
    "Published directly to your website's blog section",
    "Boost SEO rankings & ChatGPT/AI search visibility"
  ];

  const painPoints = [
    {
      icon: Clock,
      title: "Time Pain",
      description: "Spending 15+ hours per week researching trending topics, analyzing competitors, and writing quality content",
      features: [
        "Manual content research",
        "Competitor analysis overhead", 
        "Content creation bottlenecks"
      ]
    },
    {
      icon: Search,
      title: "Research & Discovery Pain",
      description: "Struggling to find what content actually works in your industry while competitors dominate",
      features: [
        "Trend identification challenges",
        "Content gap analysis",
        "Market insight gathering"
      ]
    },
    {
      icon: BarChart3,
      title: "Ranking Pain",
      description: "Creating content that gets buried on page 3 of Google while competitors rank higher",
      features: [
        "SEO optimization struggles",
        "Keyword research complexity",
        "Content performance tracking"
      ]
    },
    {
      icon: DollarSign,
      title: "Cost Pain",
      description: "Paying $3,000-$8,000/month for content agencies that produce generic content",
      features: [
        "High agency costs",
        "Generic content delivery",
        "Poor ROI on content spend"
      ]
    },
    {
      icon: Target,
      title: "Relevance Pain",
      description: "Publishing content that doesn't resonate because you're guessing what topics matter",
      features: [
        "Audience targeting issues",
        "Content relevance gaps",
        "Topic selection challenges"
      ]
    },
    {
      icon: Zap,
      title: "Speed Pain",
      description: "By the time you publish content about trending topics, competitors have captured attention",
      features: [
        "Slow content production",
        "Missed trending opportunities",
        "Publication delays"
      ]
    },
    {
      icon: Crown,
      title: "Authority Pain",
      description: "Watching less knowledgeable competitors build authority faster with consistent content",
      features: [
        "Authority building challenges",
        "Consistency issues",
        "Competitor advantage"
      ]
    }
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
          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
            <span className="bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">
              Build Authority.<br />
              Boost SEO Rankings.<br />
              Automatically
            </span>
          </h1>

          {/* NO CREDIT CARD REQUIRED text */}
          <p className="text-green-400 text-lg mb-6">
            ✨ NO CREDIT CARD REQUIRED
          </p>

          {/* Demo Access Button - moved here */}
          <div className="mb-8">
            <a href="/dashboard">
              <Button className="bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white font-semibold px-6 py-3 text-lg mb-4">
                🎯 View Demo Dashboard
              </Button>
            </a>
            <p className="text-sm text-gray-400">See the admin interface in action</p>
          </div>
          
          <p className="text-xl md:text-2xl text-gray-300 mb-12 max-w-4xl mx-auto leading-relaxed">
            Become the trusted authority in your niche with great SEO — no hassle.
          </p>

          {/* Pain Points Section */}
          <div className="mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Discover workflows
            </h2>
            <p className="text-gray-400 mb-12 max-w-2xl mx-auto">
              Ready-to-use automation so you can save time and focus on what matters most.
            </p>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto">
              {painPoints.slice(0, 4).map((pain, index) => {
                const IconComponent = pain.icon;
                const gradientColors = [
                  'from-blue-500 to-purple-600',
                  'from-pink-500 to-blue-600', 
                  'from-purple-600 to-blue-800',
                  'from-blue-400 to-purple-600'
                ];
                return (
                  <div key={index} className="bg-white rounded-xl p-6 text-left shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
                    <div className={`w-12 h-12 rounded-lg bg-gradient-to-r ${gradientColors[index]} flex items-center justify-center mb-4`}>
                      <IconComponent className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">{pain.title}</h3>
                    <p className="text-gray-600 text-sm mb-4 leading-relaxed">{pain.description}</p>
                    <ul className="space-y-2">
                      {pain.features.map((feature, featureIndex) => (
                        <li key={featureIndex} className="flex items-center text-sm text-gray-700">
                          <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mr-2 flex-shrink-0"></div>
                          {feature}
                        </li>
                      ))}
                    </ul>
                    <Button className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white">
                      Use This Workflow →
                    </Button>
                  </div>
                );
              })}
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto mt-6">
              {painPoints.slice(4).map((pain, index) => {
                const IconComponent = pain.icon;
                const gradientColors = [
                  'from-orange-500 to-red-600',
                  'from-blue-700 to-purple-900',
                  'from-green-500 to-teal-600'
                ];
                return (
                  <div key={index + 4} className="bg-white rounded-xl p-6 text-left shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
                    <div className={`w-12 h-12 rounded-lg bg-gradient-to-r ${gradientColors[index]} flex items-center justify-center mb-4`}>
                      <IconComponent className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">{pain.title}</h3>
                    <p className="text-gray-600 text-sm mb-4 leading-relaxed">{pain.description}</p>
                    <ul className="space-y-2">
                      {pain.features.map((feature, featureIndex) => (
                        <li key={featureIndex} className="flex items-center text-sm text-gray-700">
                          <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mr-2 flex-shrink-0"></div>
                          {feature}
                        </li>
                      ))}
                    </ul>
                    <Button className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white">
                      Use This Workflow →
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Animated Process Flow */}
          <div className="mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-8">
              <span className="bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">
                Our Solution:
              </span>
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

