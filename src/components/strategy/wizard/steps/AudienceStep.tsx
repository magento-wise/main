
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
  'Education', 'Entertainment', 'Travel', 'Food', 'Finance', 'Marketing'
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
        <Label className="text-white" htmlFor="targetAudience">Target Audience Description *</Label>
        <Textarea
          id="targetAudience"
          value={formData.targetAudience}
          onChange={(e) => updateFormData({ targetAudience: e.target.value })}
          placeholder="e.g., Small business owners, fitness enthusiasts, tech professionals..."
          className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 resize-none focus:ring-2 focus:ring-blue-500"
          rows={3}
          aria-describedby="targetAudience-help"
        />
        <p id="targetAudience-help" className="text-xs text-gray-500 mt-1">
          Hint: e.g., Small business owners, fitness enthusiasts, tech professionals...
        </p>
      </div>

      {/* Age Range */}
      <div className="space-y-2">
        <Label className="text-white" htmlFor="ageRange">Age Range *</Label>
        <Input
          id="ageRange"
          value={formData.ageRange}
          onChange={(e) => updateFormData({ ageRange: e.target.value })}
          placeholder="e.g., 25-45, 30+, 18-35"
          className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:ring-2 focus:ring-blue-500"
          aria-describedby="ageRange-help"
        />
        <p id="ageRange-help" className="text-xs text-gray-500 mt-1">
          e.g., 25-45, 30+, 18-35
        </p>
      </div>

      {/* Primary Location */}
      <div className="space-y-2">
        <Label className="text-white" htmlFor="primaryLocation">Primary Location *</Label>
        <Input
          id="primaryLocation"
          value={formData.primaryLocation}
          onChange={(e) => updateFormData({ primaryLocation: e.target.value })}
          placeholder="e.g., USA, Global, Europe, Urban areas"
          className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:ring-2 focus:ring-blue-500"
          aria-describedby="primaryLocation-help"
        />
        <p id="primaryLocation-help" className="text-xs text-gray-500 mt-1">
          e.g., USA, Global, Europe, Urban areas
        </p>
      </div>

      {/* Website Domain */}
      <div className="space-y-2">
        <Label className="text-white" htmlFor="websiteDomain">Website Domain</Label>
        <Input
          id="websiteDomain"
          type="url"
          value={formData.websiteDomain}
          onChange={(e) => updateFormData({ websiteDomain: e.target.value })}
          placeholder="e.g., https://yourwebsite.com"
          className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:ring-2 focus:ring-blue-500"
          aria-describedby="websiteDomain-help"
        />
        <p id="websiteDomain-help" className="text-xs text-gray-500 mt-1">
          We'll analyze your website to better understand your brand and audience
        </p>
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
