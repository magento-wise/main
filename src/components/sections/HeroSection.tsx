
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Youtube, Brain, FileText, Globe, TrendingUp, Check, Clock, Search, BarChart3, DollarSign, Target, Zap, Crown, ArrowRight } from 'lucide-react';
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

  const processSteps = [
    {
      title: "You Choose the Leaders",
      description: "Pick the most trusted voices in your niche."
    },
    {
      title: "We Monitor Trends", 
      description: "Stay ahead—never miss a trending topic again."
    },
    {
      title: "AI Transforms Content",
      description: "We turn top videos into expert blog articles in minutes."
    },
    {
      title: "Auto-Publish While You Sleep",
      description: "Fresh, optimized content goes live without lifting a finger."
    }
  ];

  return <section className="relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20 backdrop-blur-3xl"></div>
      <div className="relative container mx-auto px-6 py-20">
        {/* Header with Logo and Auth Button */}
        <div className="flex justify-between items-center mb-12">
          <div className="flex items-center">
            <img 
              src="/lovable-uploads/aa13284f-0509-4269-ba1f-df3df1a327ba.png" 
              alt="AuthorityRank" 
              className="h-12 w-auto"
            />
          </div>
          <AuthButton />
        </div>
        
        <div className="text-center max-w-5xl mx-auto">
          {/* Large Logo in Main Header */}
          <div className="mb-8">
            <img 
              src="/lovable-uploads/aa13284f-0509-4269-ba1f-df3df1a327ba.png" 
              alt="AuthorityRank" 
              className="h-24 md:h-32 w-auto mx-auto mb-6"
            />
          </div>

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
              return <div key={index} className="bg-white/5 backdrop-blur-md rounded-lg p-6 border border-white/10 text-left h-full flex flex-col">
                    <div className="flex items-center space-x-3 mb-4 h-12">
                      <IconComponent className="w-6 h-6 text-red-400 flex-shrink-0" />
                      <h3 className="text-lg font-semibold text-white">{pain.title}</h3>
                    </div>
                    <p className="text-gray-300 text-sm leading-relaxed flex-1">{pain.description}</p>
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

          {/* How The Magic Works - New Animated Process Flow */}
          <div className="mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-12">
              <span className="bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">How The Magic Works</span>
            </h2>
            
            <div className="relative max-w-6xl mx-auto">
              {/* SVG Flow Animation with Arrows */}
              <div className="hidden md:block absolute inset-0 pointer-events-none">
                <svg className="w-full h-full" viewBox="0 0 800 200" fill="none">
                  {/* Animated flow line */}
                  <path
                    d="M 150 100 Q 275 50 400 100 Q 525 150 650 100"
                    stroke="url(#flowGradient)"
                    strokeWidth="3"
                    fill="none"
                    strokeDasharray="10,5"
                    className="animate-[dash_3s_linear_infinite]"
                  />
                  {/* Arrow markers along the path */}
                  <defs>
                    <linearGradient id="flowGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#10B981" />
                      <stop offset="50%" stopColor="#3B82F6" />
                      <stop offset="100%" stopColor="#8B5CF6" />
                    </linearGradient>
                    <marker id="arrowhead" markerWidth="10" markerHeight="7" 
                     refX="9" refY="3.5" orient="auto">
                      <polygon points="0 0, 10 3.5, 0 7" fill="url(#flowGradient)" />
                    </marker>
                    <style>
                      {`
                        @keyframes dash {
                          to {
                            stroke-dashoffset: -30;
                          }
                        }
                      `}
                    </style>
                  </defs>
                  {/* Arrow points along the curve */}
                  <circle cx="275" cy="75" r="2" fill="url(#flowGradient)">
                    <animateTransform
                      attributeName="transform"
                      attributeType="XML"
                      type="translate"
                      values="0,0; 25,-25; 0,0"
                      dur="2s"
                      repeatCount="indefinite"
                    />
                  </circle>
                  <circle cx="525" cy="125" r="2" fill="url(#flowGradient)">
                    <animateTransform
                      attributeName="transform"
                      attributeType="XML"
                      type="translate"
                      values="0,0; 25,25; 0,0"
                      dur="2s"
                      repeatCount="indefinite"
                    />
                  </circle>
                </svg>
              </div>

              {/* Process Steps */}
              <div className="grid md:grid-cols-4 gap-8 relative z-10 items-stretch">
                {processSteps.map((step, index) => (
                  <div key={index} className="text-center flex flex-col">
                    {/* Step Number Circle */}
                    <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-r from-green-500 to-blue-500 rounded-full flex items-center justify-center text-white font-bold text-xl border-4 border-white/20 shadow-lg">
                      {index + 1}
                    </div>
                    
                    {/* Step Content */}
                    <div className="bg-white/5 backdrop-blur-md rounded-lg p-6 border border-white/10 flex-1 flex flex-col">
                      <h3 className="text-lg font-semibold text-white mb-3">
                        {step.title}
                      </h3>
                      <p className="text-gray-300 text-sm leading-relaxed flex-1">
                        {step.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Mobile flow indicators with arrows */}
              <div className="md:hidden flex justify-center mt-6 items-center space-x-2">
                {processSteps.map((_, index) => (
                  <div key={index} className="flex items-center">
                    <div className="w-3 h-3 bg-gradient-to-r from-green-500 to-blue-500 rounded-full"></div>
                    {index < processSteps.length - 1 && (
                      <div className="flex items-center mx-2">
                        <div className="w-6 h-0.5 bg-gradient-to-r from-green-500 to-blue-500"></div>
                        <ArrowRight className="w-3 h-3 text-blue-400 ml-1" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <p className="text-lg text-green-400 font-semibold mt-8">💡 100% Automated - Your Blog Updates Itself</p>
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
