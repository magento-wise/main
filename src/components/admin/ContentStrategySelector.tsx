
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Target } from 'lucide-react';

interface ContentStrategy {
  id: string;
  title: string;
  description: string;
  icon: string;
}

interface ContentStrategySelectorProps {
  value?: string;
  onChange: (strategyId: string) => void;
  className?: string;
}

const ContentStrategySelector: React.FC<ContentStrategySelectorProps> = ({ 
  value, 
  onChange, 
  className 
}) => {
  const strategies: ContentStrategy[] = [
    { 
      id: 'brand_building', 
      title: 'Brand Building', 
      description: 'Focus on storytelling & authority',
      icon: <Target className="h-4 w-4" />
    },
    { 
      id: 'lead_generation', 
      title: 'Lead Generation', 
      description: 'Maximize conversions & CTAs',
      icon: '📈'
    },
    { 
      id: 'seo_domination', 
      title: 'SEO Domination', 
      description: 'Keyword-rich, search-optimized',
      icon: '🔍'
    },
    { 
      id: 'community_building', 
      title: 'Community Building', 
      description: 'Engagement & interaction focus',
      icon: '👥'
    },
    { 
      id: 'product_education', 
      title: 'Product Education', 
      description: 'Teaching & how-to content',
      icon: '📚'
    }
  ];

  return (
    <Card className={`bg-white/5 backdrop-blur-md border-white/10 ${className}`}>
      <CardHeader>
        <CardTitle className="text-white">Content Strategy</CardTitle>
        <CardDescription className="text-gray-300">
          Select the primary content strategy for this client
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {strategies.map(strategy => (
            <Button
              key={strategy.id}
              onClick={() => onChange(strategy.id)}
              variant="outline"
              className={`h-auto p-4 text-left transition-colors ${
                value === strategy.id 
                  ? 'border-blue-500 bg-blue-500/20 text-blue-400' 
                  : 'border-white/20 bg-white/5 text-white hover:bg-white/10'
              }`}
            >
              <div className="w-full">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-2xl">{strategy.icon}</span>
                  <h3 className="font-semibold text-sm">{strategy.title}</h3>
                </div>
                <p className="text-xs opacity-80">{strategy.description}</p>
              </div>
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default ContentStrategySelector;
