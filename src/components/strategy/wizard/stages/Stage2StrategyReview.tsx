
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Target, Users, MessageCircle, Lightbulb, Megaphone, Palette, Edit } from 'lucide-react';
import StrategyEditModal from '../components/StrategyEditModal';

interface Strategy {
  contentGoals: string[];
  targetAudience: string;
  toneStyle: string[];
  contentTopics: string[];
  callToActions: string[];
  brandColors: {
    primary: string;
    secondary: string;
    accent?: string;
  };
  visualStyle: string;
}

interface Stage2StrategyReviewProps {
  strategy: Strategy;
  brandColors: { primary: string; secondary: string; accent?: string };
  onSaveAndContinue: () => void;
  onGoToAdvanced: () => void;
  onUpdateField: (field: keyof Strategy, value: any) => void;
}

const Stage2StrategyReview: React.FC<Stage2StrategyReviewProps> = ({
  strategy,
  brandColors,
  onSaveAndContinue,
  onGoToAdvanced,
  onUpdateField
}) => {
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingField, setEditingField] = useState<keyof Strategy | null>(null);

  console.log('Stage2StrategyReview props:', { strategy, brandColors });

  const handleEdit = (field: keyof Strategy) => {
    setEditingField(field);
    setEditModalOpen(true);
  };

  // Safety check to ensure strategy exists and has all required fields
  if (!strategy || !strategy.contentGoals || !strategy.toneStyle || !strategy.contentTopics || !strategy.callToActions) {
    return (
      <div className="space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-white mb-4">
            Loading Strategy...
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Please wait while we prepare your content strategy.
          </p>
        </div>
      </div>
    );
  }

  // Use brandColors from props (which comes from the hook) as the primary source
  const activeBrandColors = brandColors;

  console.log('Active brand colors in Stage2:', activeBrandColors);

  const strategyCards = [
    {
      icon: Target,
      title: 'Content Goals',
      field: 'contentGoals' as keyof Strategy,
      content: strategy.contentGoals || [],
      renderContent: (content: string[]) => (
        <div className="space-y-1">
          {content.map((goal, index) => (
            <Badge key={index} variant="secondary" className="mr-1 mb-1">
              {goal}
            </Badge>
          ))}
        </div>
      )
    },
    {
      icon: Users,
      title: 'Target Audience',
      field: 'targetAudience' as keyof Strategy,
      content: strategy.targetAudience || '',
      renderContent: (content: string) => (
        <p className="text-gray-300">{content}</p>
      )
    },
    {
      icon: MessageCircle,
      title: 'Tone & Style',
      field: 'toneStyle' as keyof Strategy,
      content: strategy.toneStyle || [],
      renderContent: (content: string[]) => (
        <div className="space-y-1">
          {content.map((tone, index) => (
            <Badge key={index} variant="outline" className="mr-1 mb-1 text-white border-white/20">
              {tone}
            </Badge>
          ))}
        </div>
      )
    },
    {
      icon: Lightbulb,
      title: 'Content Topics',
      field: 'contentTopics' as keyof Strategy,
      content: strategy.contentTopics || [],
      renderContent: (content: string[]) => (
        <div className="space-y-1">
          {content.map((topic, index) => (
            <Badge key={index} variant="secondary" className="mr-1 mb-1">
              {topic}
            </Badge>
          ))}
        </div>
      )
    },
    {
      icon: Megaphone,
      title: 'Call-to-Actions',
      field: 'callToActions' as keyof Strategy,
      content: strategy.callToActions || [],
      renderContent: (content: string[]) => (
        <div className="space-y-1">
          {content.map((cta, index) => (
            <Badge key={index} variant="secondary" className="mr-1 mb-1">
              {cta}
            </Badge>
          ))}
        </div>
      )
    },
    {
      icon: Palette,
      title: 'Brand Colors & Visual Style',
      field: 'brandColors' as keyof Strategy,
      content: activeBrandColors,
      renderContent: () => (
        <div className="space-y-3">
          <div className="flex items-center space-x-2">
            <div 
              className="w-4 h-4 rounded-full border border-white/20" 
              style={{ backgroundColor: activeBrandColors.primary }}
            />
            <span className="text-gray-300 text-sm">Primary: {activeBrandColors.primary}</span>
          </div>
          <div className="flex items-center space-x-2">
            <div 
              className="w-4 h-4 rounded-full border border-white/20" 
              style={{ backgroundColor: activeBrandColors.secondary }}
            />
            <span className="text-gray-300 text-sm">Secondary: {activeBrandColors.secondary}</span>
          </div>
          <p className="text-gray-300 text-sm">Style: {strategy.visualStyle || 'Professional'}</p>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-4xl font-bold text-white mb-4">
          We've Built Your Content Strategy – Review & Refine
        </h1>
        <p className="text-xl text-gray-300 max-w-3xl mx-auto">
          Here's what we've learned from your website. You can edit anything before we move on.
        </p>
      </div>

      {/* Strategy Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {strategyCards.map((card) => (
          <Card key={card.field} className="bg-white/5 backdrop-blur-sm border-white/10 hover:bg-white/10 transition-colors">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-white flex items-center">
                <card.icon className="w-5 h-5 mr-2" style={{ color: activeBrandColors.primary }} />
                {card.title}
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleEdit(card.field)}
                className="text-gray-300 hover:text-white hover:bg-white/10"
              >
                <Edit className="w-4 h-4" />
              </Button>
            </CardHeader>
            <CardContent>
              {card.renderContent(card.content as any)}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-4 justify-center max-w-md mx-auto">
        <Button
          onClick={onSaveAndContinue}
          className="flex-1 h-12 text-lg font-semibold"
          style={{ 
            backgroundColor: activeBrandColors.primary,
            borderColor: activeBrandColors.primary 
          }}
        >
          Looks Good – Save & Continue
        </Button>
        <Button
          onClick={onGoToAdvanced}
          variant="outline"
          className="flex-1 h-12 text-lg border-white/20 text-white hover:bg-white/10"
        >
          Go to Advanced Settings
        </Button>
      </div>

      {/* Edit Modal */}
      <StrategyEditModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        field={editingField}
        strategy={strategy}
        onUpdateField={onUpdateField}
      />
    </div>
  );
};

export default Stage2StrategyReview;
