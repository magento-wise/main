
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BarChart3 } from 'lucide-react';

interface QuickSetupTemplatesProps {
  onQuickSetup: (industryType: string) => void;
}

const QuickSetupTemplates: React.FC<QuickSetupTemplatesProps> = ({ onQuickSetup }) => {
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
          <Button
            variant="outline"
            onClick={() => onQuickSetup('b2b')}
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
          >
            🏢 B2B
          </Button>
          <Button
            variant="outline"
            onClick={() => onQuickSetup('ecommerce')}
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
          >
            🛍️ E-commerce
          </Button>
          <Button
            variant="outline"
            onClick={() => onQuickSetup('tech')}
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
          >
            💡 Tech
          </Button>
          <Button
            variant="outline"
            onClick={() => onQuickSetup('health')}
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
          >
            🏥 Health
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default QuickSetupTemplates;
