
import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import TagSelector from '../TagSelector';

interface GoalsStepProps {
  formData: any;
  updateFormData: (updates: any) => void;
}

const contentGoalTags = [
  'Build trust', 'Sell more', 'Be known as expert', 'Generate leads', 
  'Increase engagement', 'Build community', 'Launch product', 'Brand awareness'
];

const painPointTags = [
  'Lack of time', 'Too expensive', 'Complex solutions', 'Poor results', 
  'No guidance', 'Overwhelming options', 'Trust issues', 'Technical difficulties'
];

const emotionTags = [
  'Inspired', 'Confident', 'Excited', 'Motivated', 'Informed', 
  'Reassured', 'Empowered', 'Connected', 'Curious'
];

const GoalsStep: React.FC<GoalsStepProps> = ({ formData, updateFormData }) => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white mb-2">Goals & Pain Points</h2>
        <p className="text-gray-300 mb-6">Define what you want to achieve and what problems you solve</p>
      </div>

      {/* Content Goals */}
      <div className="space-y-2">
        <Label className="text-white">Content Goals *</Label>
        <TagSelector
          predefinedTags={contentGoalTags}
          selectedTags={formData.contentGoals}
          onTagsChange={(tags) => updateFormData({ contentGoals: tags })}
        />
        <p className="text-xs text-gray-500 mt-1">
          What do you want your content to accomplish?
        </p>
      </div>

      {/* Audience Pain Points */}
      <div className="space-y-2">
        <Label className="text-white">Audience Pain Points *</Label>
        <TagSelector
          predefinedTags={painPointTags}
          selectedTags={formData.audiencePainPoints}
          onTagsChange={(tags) => updateFormData({ audiencePainPoints: tags })}
        />
        <p className="text-xs text-gray-500 mt-1">
          What problems or challenges does your audience face?
        </p>
      </div>

      {/* Desired Achievements */}
      <div className="space-y-2">
        <Label className="text-white" htmlFor="desiredAchievements">What does this audience want to achieve?</Label>
        <Input
          id="desiredAchievements"
          value={formData.desiredAchievements}
          onChange={(e) => updateFormData({ desiredAchievements: e.target.value })}
          placeholder="e.g., 'Lose weight after 40' / 'Get more leads as a small business' / 'Build a personal brand'"
          className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:ring-2 focus:ring-blue-500"
          aria-describedby="desiredAchievements-help"
        />
        <p id="desiredAchievements-help" className="text-xs text-gray-500 mt-1">
          Hint: Think about their ultimate goal or desired outcome
        </p>
      </div>

      {/* Desired Emotions */}
      <div className="space-y-2">
        <Label className="text-white">Desired Emotions</Label>
        <TagSelector
          predefinedTags={emotionTags}
          selectedTags={formData.desiredEmotions}
          onTagsChange={(tags) => updateFormData({ desiredEmotions: tags })}
        />
        <p className="text-xs text-gray-500 mt-1">
          How should your audience feel after consuming your content?
        </p>
      </div>
    </div>
  );
};

export default GoalsStep;
