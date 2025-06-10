
import React, { useState } from 'react';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import TagSelector from '../TagSelector';

interface AudienceStepProps {
  formData: any;
  updateFormData: (updates: any) => void;
}

const audienceInterestTags = [
  'Health & Fitness', 'Business Growth', 'Technology', 'Lifestyle', 
  'Education', 'Entertainment', 'Travel', 'Food', 'Finance', 'Marketing'
];

const ageRangeOptions = [
  { value: '18-24', label: '18-24' },
  { value: '25-34', label: '25-34' },
  { value: '35-44', label: '35-44' },
  { value: '45-54', label: '45-54' },
  { value: '55-64', label: '55-64' },
  { value: '65+', label: '65+' },
  { value: '18-34', label: '18-34 (Millennials/Gen Z)' },
  { value: '35-54', label: '35-54 (Gen X)' },
  { value: '25-45', label: '25-45 (Working Professionals)' },
  { value: 'All ages', label: 'All ages' }
];

const AudienceStep: React.FC<AudienceStepProps> = ({ formData, updateFormData }) => {
  const [websiteError, setWebsiteError] = useState('');

  const validateWebsiteUrl = (url: string) => {
    if (!url) {
      setWebsiteError('');
      return true;
    }

    // Check if URL starts with http:// or https://
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      setWebsiteError('URL must start with http:// or https://');
      return false;
    }

    // Basic URL validation
    try {
      new URL(url);
      setWebsiteError('');
      return true;
    } catch {
      setWebsiteError('Please enter a valid URL (e.g., https://yourwebsite.com)');
      return false;
    }
  };

  const handleWebsiteChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    updateFormData({ websiteDomain: value });
    validateWebsiteUrl(value);
  };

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
          value={formData.targetAudience || ''}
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
        <Select
          value={formData.ageRange || ''}
          onValueChange={(value) => updateFormData({ ageRange: value })}
        >
          <SelectTrigger className="bg-white/10 border-white/20 text-white focus:ring-2 focus:ring-blue-500">
            <SelectValue placeholder="Select age range" />
          </SelectTrigger>
          <SelectContent className="bg-white border border-gray-300 shadow-lg z-50">
            {ageRangeOptions.map((option) => (
              <SelectItem key={option.value} value={option.value} className="text-gray-900 hover:bg-gray-100">
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p id="ageRange-help" className="text-xs text-gray-500 mt-1">
          Select the primary age group of your target audience
        </p>
      </div>

      {/* Primary Location */}
      <div className="space-y-2">
        <Label className="text-white" htmlFor="primaryLocation">Primary Location *</Label>
        <Input
          id="primaryLocation"
          value={formData.primaryLocation || ''}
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
          value={formData.websiteDomain || ''}
          onChange={handleWebsiteChange}
          placeholder="e.g., https://yourwebsite.com"
          className={`bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:ring-2 focus:ring-blue-500 ${
            websiteError ? 'border-red-500 focus:ring-red-500' : ''
          }`}
          aria-describedby="websiteDomain-help"
        />
        {websiteError && (
          <p className="text-xs text-red-400 mt-1">
            {websiteError}
          </p>
        )}
        <p id="websiteDomain-help" className="text-xs text-gray-500 mt-1">
          We'll analyze your website to better understand your brand and audience
        </p>
      </div>

      {/* Audience Interests */}
      <div className="space-y-2">
        <Label className="text-white">Audience Interests</Label>
        <TagSelector
          predefinedTags={audienceInterestTags}
          selectedTags={formData.audienceInterests || []}
          onTagsChange={(tags) => updateFormData({ audienceInterests: tags })}
        />
      </div>
    </div>
  );
};

export default AudienceStep;
