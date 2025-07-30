import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import AuthButton from '@/components/AuthButton';

// Custom keyframes for floating animation
const floatingKeyframes = `
  @keyframes floating {
    0%, 100% {
      transform: translateY(0px);
    }
    50% {
      transform: translateY(-10px);
    }
  }
  
  @keyframes gradientShift {
    0%, 100% {
      background-position: 0% 50%;
    }
    50% {
      background-position: 100% 50%;
    }
  }
  
  .animate-floating {
    animation: floating 3s ease-in-out infinite;
  }
  
  .animate-gradient-shift {
    background-size: 200% 200%;
    animation: gradientShift 8s ease-in-out infinite;
  }
`;

const MinimalHeroSection = () => {
  return (
    <section className="relative min-h-screen overflow-hidden">
      {/* Inject custom keyframes */}
      <style>{floatingKeyframes}</style>
      {/* Beautiful gradient background using design tokens */}
      <div 
        className="absolute inset-0"
        style={{
          background: `linear-gradient(135deg, 
            hsl(220 45% 6%) 0%, 
            hsl(260 35% 15%) 50%, 
            hsl(220 45% 8%) 100%)`
        }}
      />
      
      {/* Subtle animated overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-600/5 to-purple-600/5 animate-pulse" 
           style={{ animationDuration: '4s' }} />
      
      {/* Content container */}
      <div className="relative z-10 container mx-auto px-6 py-8 flex flex-col min-h-screen">
        {/* Header with minimal auth button */}
        <div className="flex justify-between items-center mb-16 animate-fade-in">
          <div className="flex items-center">
            <img 
              src="/lovable-uploads/817142a8-55be-4fdd-b13a-94c96ac0e430.png" 
              alt="AuthorityRank" 
              className="h-10 w-auto opacity-90 hover:opacity-100 transition-opacity duration-300" 
            />
          </div>
          <AuthButton />
        </div>
        
        {/* Main hero content - centered */}
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center max-w-6xl mx-auto">
            {/* Elegant logo display */}
            <div className="mb-12 animate-fade-in" style={{ animationDelay: '0.2s', animationFillMode: 'both' }}>
              <img 
                src="/lovable-uploads/817142a8-55be-4fdd-b13a-94c96ac0e430.png" 
                alt="AuthorityRank" 
                className="h-24 md:h-32 w-auto mx-auto opacity-90 animate-floating" 
              />
            </div>
            
            {/* Beautiful main title with gradient text */}
            <h1 className="text-6xl md:text-8xl lg:text-9xl font-bold leading-tight mb-8 animate-fade-in" 
                style={{ animationDelay: '0.4s', animationFillMode: 'both' }}>
              <span 
                className="bg-clip-text text-transparent animate-gradient-shift"
                style={{
                  background: `linear-gradient(135deg, 
                    hsl(158 67% 55%) 0%, 
                    hsl(217 91% 60%) 50%, 
                    hsl(263 67% 65%) 100%)`,
                  WebkitBackgroundClip: 'text'
                }}
              >
                Your Authority.<br />
                Your SEO Rank.<br />
                Our Business.
              </span>
            </h1>
            
            {/* Elegant subtitle */}
            <p className="text-xl md:text-3xl text-white/80 mb-12 leading-relaxed max-w-4xl mx-auto animate-fade-in font-light" 
               style={{ 
                 animationDelay: '0.6s', 
                 animationFillMode: 'both',
                 color: 'hsl(220 15% 75%)'
               }}>
              Build Authority. Own Trends Instantly. Boost SEO Rankings.
              <br />
              <span className="text-lg md:text-xl mt-2 block" style={{ color: 'hsl(220 10% 55%)' }}>
                Automatically.
              </span>
            </p>
            
            {/* Beautiful CTA button */}
            <div className="animate-fade-in" style={{ animationDelay: '0.8s', animationFillMode: 'both' }}>
              <Link to="/dashboard">
                <Button 
                  className="px-12 py-4 text-xl font-semibold rounded-full border-2 border-transparent transition-all duration-300 hover:scale-105 shadow-lg hover:shadow-xl"
                  style={{
                    background: `linear-gradient(135deg, 
                      hsl(158 67% 55%) 0%, 
                      hsl(217 91% 60%) 100%)`,
                    color: 'white'
                  }}
                >
                  Try the Live Demo
                </Button>
              </Link>
              <p className="text-sm mt-4 opacity-60" style={{ color: 'hsl(220 10% 55%)' }}>
                NO CREDIT CARD REQUIRED
              </p>
            </div>
          </div>
        </div>
        
        {/* Minimal footer spacing */}
        <div className="h-16" />
      </div>
    </section>
  );
};

export default MinimalHeroSection;