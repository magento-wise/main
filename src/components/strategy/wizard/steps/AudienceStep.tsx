
import React from 'react';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import TagSelector from '../TagSelector';

interface AudienceStepProps {
  formData: any;
  updateFormData: (updates: any) => void;
}

const audienceInterestTags = [
  'Health & Fitness', 'Business Growth', 'Technology', 'Lifestyle', 
  'Education', 'Entertainment', 'Travel', 'Food'
];

const AudienceStep: React.FC<AudienceStepProps> = ({ formData, updateFormData }) => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white mb-2">Define Your Target Audience</h2>
        <p className="text-gray-300 mb-6">Help us understand who you're creating content for</p>
      </div>

      {/* Target Audience Description */}
      <div className="space-y-2">
        <Label className="text-white">Target Audience Description *</Label>
        <Textarea
          value={formData.targetAudience}
          onChange={(e) => updateFormData({ targetAudience: e.target.value })}
          placeholder="e.g., Small business owners, fitness enthusiasts, tech professionals..."
          className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 resize-none"
          rows={3}
        />
        <p className="text-sm text-gray-400">
          Hint: Describe your ideal customer or follower in 1-2 sentences
        </p>
      </div>

      {/* Age Range */}
      <div className="space-y-2">
        <Label className="text-white">Age Range *</Label>
        <Input
          value={formData.ageRange}
          onChange={(e) => updateFormData({ ageRange: e.target.value })}
          placeholder="e.g., 25-45, 30+, 18-35"
          className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
        />
      </div>

      {/* Primary Location */}
      <div className="space-y-2">
        <Label className="text-white">Primary Location *</Label>
        <Input
          value={formData.primaryLocation}
          onChange={(e) => updateFormData({ primaryLocation: e.target.value })}
          placeholder="e.g., USA, Global, Europe, Urban areas"
          className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
        />
      </div>

      {/* Audience Interests */}
      <div className="space-y-2">
        <Label className="text-white">Audience Interests</Label>
        <TagSelector
          predefinedTags={audienceInterestTags}
          selectedTags={formData.audienceInterests}
          onTagsChange={(tags) => updateFormData({ audienceInterests: tags })}
        />
      </div>
    </div>
  );
};

export default AudienceStep;
