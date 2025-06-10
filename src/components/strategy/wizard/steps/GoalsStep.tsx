
import React from 'react';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Target, TrendingUp, Users, Award, Heart, Zap, Eye, Rocket, X } from 'lucide-react';
import { WizardFormData } from '../types/wizardTypes';

interface GoalsStepProps {
  formData: WizardFormData;
  updateFormData: (field: keyof WizardFormData, value: any) => void;
}

const GoalsStep: React.FC<GoalsStepProps> = ({ formData, updateFormData }) => {
  const contentGoalOptions = [
    { id: 'trust', label: 'Build trust with audience', icon: Heart },
    { id: 'leads', label: 'Generate more leads', icon: TrendingUp },
    { id: 'sales', label: 'Increase sales', icon: Target },
    { id: 'expert', label: 'Become known as expert', icon: Award },
    { id: 'engagement', label: 'Boost engagement', icon: Zap },
    { id: 'community', label: 'Grow community', icon: Users },
    { id: 'awareness', label: 'Brand awareness', icon: Eye },
    { id: 'product', label: 'Launch new product', icon: Rocket },
  ];

  const challengeOptions = [
    'Lack of time',
    'Too expensive solutions',
    'Information overwhelm',
    'Poor past results',
    "Don't trust experts",
    'Complex solutions',
    'No clear guidance'
  ];

  const handleGoalToggle = (goalId: string) => {
    const currentGoals = formData.contentGoals || [];
    const goalLabel = contentGoalOptions.find(g => g.id === goalId)?.label || goalId;
    
    if (currentGoals.includes(goalLabel)) {
      updateFormData('contentGoals', currentGoals.filter(g => g !== goalLabel));
    } else if (currentGoals.length < 4) {
      updateFormData('contentGoals', [...currentGoals, goalLabel]);
    }
  };

  const handleChallengeToggle = (challenge: string) => {
    const currentChallenges = formData.audienceChallenges || [];
    if (currentChallenges.includes(challenge)) {
      updateFormData('audienceChallenges', currentChallenges.filter(c => c !== challenge));
    } else if (currentChallenges.length < 3) {
      updateFormData('audienceChallenges', [...currentChallenges, challenge]);
    }
  };

  const isGoalSelected = (goalId: string) => {
    const goalLabel = contentGoalOptions.find(g => g.id === goalId)?.label || goalId;
    return formData.contentGoals.includes(goalLabel);
  };

  return (
    <div className="space-y-8">
      {/* Content Goals */}
      <div className="space-y-4">
        <Label className="text-white text-lg font-medium">
          Content Goals *
        </Label>
        <p className="text-gray-400">
          What would you love your content to accomplish? (Select 1-4 goals)
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {contentGoalOptions.map((goal) => {
            const Icon = goal.icon;
            const isSelected = isGoalSelected(goal.id);
            const isDisabled = !isSelected && formData.contentGoals.length >= 4;
            
            return (
              <Button
                key={goal.id}
                variant="outline"
                onClick={() => handleGoalToggle(goal.id)}
                disabled={isDisabled}
                className={`p-4 h-auto justify-start text-left ${
                  isSelected
                    ? 'bg-blue-500/20 border-blue-500 text-blue-300'
                    : 'bg-white/5 border-white/20 text-white hover:bg-white/10'
                } ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <Icon className="w-5 h-5 mr-3 flex-shrink-0" />
                <span className="font-medium">{goal.label}</span>
              </Button>
            );
          })}
        </div>

        {/* Selected Goals */}
        {formData.contentGoals.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4">
            {formData.contentGoals.map((goal) => (
              <Badge key={goal} variant="secondary" className="bg-blue-500/20 text-blue-300 border-blue-500/30">
                {goal}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    updateFormData('contentGoals', formData.contentGoals.filter(g => g !== goal));
                  }}
                  className="ml-1 h-4 w-4 p-0 hover:bg-transparent"
                >
                  <X className="h-3 w-3" />
                </Button>
              </Badge>
            ))}
          </div>
        )}
      </div>

      {/* Audience Challenges */}
      <div className="space-y-4">
        <Label className="text-white text-lg font-medium">
          Audience Challenges (Optional)
        </Label>
        <p className="text-gray-400">
          What challenges does your audience face? (Maximum 3 selections)
        </p>
        
        <div className="flex flex-wrap gap-2">
          {challengeOptions.map((challenge) => (
            <Button
              key={challenge}
              variant={formData.audienceChallenges.includes(challenge) ? "default" : "outline"}
              size="sm"
              onClick={() => handleChallengeToggle(challenge)}
              disabled={!formData.audienceChallenges.includes(challenge) && formData.audienceChallenges.length >= 3}
              className={`${
                formData.audienceChallenges.includes(challenge)
                  ? 'bg-purple-500 text-white border-purple-500'
                  : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
              } ${(!formData.audienceChallenges.includes(challenge) && formData.audienceChallenges.length >= 3) ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {challenge}
            </Button>
          ))}
        </div>
      </div>

      {/* Secret Dreams */}
      <div className="space-y-3">
        <Label htmlFor="secretDreams" className="text-white text-lg font-medium">
          Secret Dreams (Optional)
        </Label>
        <p className="text-gray-400 text-sm">
          Think about their deepest desires and aspirations
        </p>
        <Textarea
          id="secretDreams"
          value={formData.secretDreams}
          onChange={(e) => updateFormData('secretDreams', e.target.value)}
          placeholder="e.g., 'Get more clients without aggressive marketing' / 'Feel confident in their own skin' / 'Achieve financial freedom'"
          className="bg-white/10 border-white/20 text-white placeholder-gray-400"
          maxLength={150}
        />
        <p className="text-gray-400 text-sm">
          {formData.secretDreams.length}/150 characters
        </p>
      </div>
    </div>
  );
};

export default GoalsStep;
