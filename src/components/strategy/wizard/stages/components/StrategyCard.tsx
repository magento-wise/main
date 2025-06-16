
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Edit, LucideIcon } from 'lucide-react';
import { Strategy, BrandColors } from '../types';

interface StrategyCardProps {
  icon: LucideIcon;
  title: string;
  field: keyof Strategy;
  content: any;
  brandColors: BrandColors;
  onEdit: (field: keyof Strategy) => void;
  renderContent: (content: any) => React.ReactNode;
}

const StrategyCard: React.FC<StrategyCardProps> = ({
  icon: Icon,
  title,
  field,
  content,
  brandColors,
  onEdit,
  renderContent
}) => {
  return (
    <Card className="bg-white/5 backdrop-blur-sm border-white/10 hover:bg-white/10 transition-colors">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-white flex items-center">
          <Icon className="w-5 h-5 mr-2" style={{ color: brandColors.primary }} />
          {title}
        </CardTitle>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onEdit(field)}
          className="text-gray-300 hover:text-white hover:bg-white/10"
        >
          <Edit className="w-4 h-4" />
        </Button>
      </CardHeader>
      <CardContent>
        {renderContent(content)}
      </CardContent>
    </Card>
  );
};

export default StrategyCard;
