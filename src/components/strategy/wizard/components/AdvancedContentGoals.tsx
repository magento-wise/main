
import React from 'react';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';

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

interface AdvancedContentGoalsProps {
  strategy: Strategy;
  onUpdateField: (field: keyof Strategy, value: any) => void;
}

const AdvancedContentGoals: React.FC<AdvancedContentGoalsProps> = ({
  strategy,
  onUpdateField
}) => {
  const primaryGoals = [
    'Build brand authority',
    'Generate leads',
    'Increase website traffic',
    'Boost social media engagement',
    'Educate audience',
    'Drive sales'
  ];

  const secondaryGoals = [
    'Improve SEO rankings',
    'Build email list',
    'Establish thought leadership',
    'Increase brand awareness',
    'Support customer retention',
    'Create viral content'
  ];

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-white mb-4">Primary Content Goals</h3>
        <div className="grid grid-cols-2 gap-3">
          {primaryGoals.map((goal) => (
            <div key={goal} className="flex items-center space-x-2">
              <Checkbox
                id={`primary-${goal}`}
                checked={strategy.contentGoals.includes(goal)}
                onCheckedChange={(checked) => {
                  if (checked) {
                    onUpdateField('contentGoals', [...strategy.contentGoals, goal]);
                  } else {
                    onUpdateField('contentGoals', strategy.contentGoals.filter(g => g !== goal));
                  }
                }}
              />
              <Label htmlFor={`primary-${goal}`} className="text-white text-sm">
                {goal}
              </Label>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-white mb-4">Secondary Objectives</h3>
        <div className="grid grid-cols-2 gap-3">
          {secondaryGoals.map((goal) => (
            <div key={goal} className="flex items-center space-x-2">
              <Checkbox
                id={`secondary-${goal}`}
                checked={strategy.contentGoals.includes(goal)}
                onCheckedChange={(checked) => {
                  if (checked) {
                    onUpdateField('contentGoals', [...strategy.contentGoals, goal]);
                  } else {
                    onUpdateField('contentGoals', strategy.contentGoals.filter(g => g !== goal));
                  }
                }}
              />
              <Label htmlFor={`secondary-${goal}`} className="text-white text-sm">
                {goal}
              </Label>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdvancedContentGoals;
