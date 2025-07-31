
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BarChart3, Building2, Lightbulb, Heart, ShoppingCart } from 'lucide-react';

interface QuickSetupTemplatesProps {
  onQuickSetup: (industryType: string) => void;
}

const QuickSetupTemplates: React.FC<QuickSetupTemplatesProps> = ({ onQuickSetup }) => {
  const templates = [
    { id: 'b2b', name: 'B2B', description: 'Professional business content', icon: <Building2 className="h-4 w-4" /> },
    { id: 'ecommerce', name: 'E-commerce', description: 'Online shopping and retail', icon: <ShoppingCart className="h-4 w-4" /> },
    { id: 'tech', name: 'Tech', description: 'Technology and innovation', icon: <Lightbulb className="h-4 w-4" /> },
    { id: 'health', name: 'Health', description: 'Healthcare and wellness', icon: <Heart className="h-4 w-4" /> }
  ];

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <BarChart3 className="w-5 h-5 mr-2" />
          Quick Setup Templates
        </CardTitle>
        <CardDescription className="text-gray-300">
          Get started quickly with industry-optimized templates
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-3">
          {templates.map((template) => (
            <Button
              key={template.id}
              variant="outline"
              onClick={() => onQuickSetup(template.id)}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              {template.icon}
              {template.name}
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default QuickSetupTemplates;
