
import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';
import { WizardFormData } from '../types/wizardTypes';

interface AudienceStepProps {
  formData: WizardFormData;
  updateFormData: (field: keyof WizardFormData, value: any) => void;
}

const AudienceStep: React.FC<AudienceStepProps> = ({ formData, updateFormData }) => {
  const industryOptions = [
    'Health & Wellness',
    'Marketing',
    'Finance',
    'Technology',
    'Education',
    'Business Consulting',
    'Lifestyle',
    'Parenting',
    'Food & Nutrition',
    'Entertainment'
  ];

  const handleInterestToggle = (interest: string) => {
    const currentInterests = formData.interests || [];
    if (currentInterests.includes(interest)) {
      updateFormData('interests', currentInterests.filter(i => i !== interest));
    } else if (currentInterests.length < 3) {
      updateFormData('interests', [...currentInterests, interest]);
    }
  };

  const handleCustomInterest = (customInterest: string) => {
    if (customInterest.trim() && !formData.interests.includes(customInterest) && formData.interests.length < 3) {
      updateFormData('interests', [...formData.interests, customInterest.trim()]);
    }
  };

  return (
    <div className="space-y-8">
      {/* Audience Description */}
      <div className="space-y-3">
        <Label htmlFor="targetAudience" className="text-white text-lg font-medium">
          Audience Description *
        </Label>
        <Textarea
          id="targetAudience"
          value={formData.targetAudience}
          onChange={(e) => updateFormData('targetAudience', e.target.value)}
          placeholder="e.g., Small business owners, tech consultants, women over 40, marketing managers, fitness coaches..."
          className="bg-white/10 border-white/20 text-white placeholder-gray-400 min-h-[100px]"
          maxLength={200}
        />
        <p className="text-gray-400 text-sm">
          Think about your ideal customer or client ({formData.targetAudience.length}/200)
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Primary Location */}
        <div className="space-y-3">
          <Label htmlFor="primaryLocation" className="text-white text-lg font-medium">
            Primary Location *
          </Label>
          <Select value={formData.primaryLocation} onValueChange={(value) => updateFormData('primaryLocation', value)}>
            <SelectTrigger className="bg-white/10 border-white/20 text-white">
              <SelectValue placeholder="Select location" />
            </SelectTrigger>
            <SelectContent className="bg-gray-800 border-gray-600">
              <SelectItem value="Israel" className="text-white hover:bg-gray-700">Israel</SelectItem>
              <SelectItem value="USA" className="text-white hover:bg-gray-700">USA</SelectItem>
              <SelectItem value="Europe" className="text-white hover:bg-gray-700">Europe</SelectItem>
              <SelectItem value="Global" className="text-white hover:bg-gray-700">Global</SelectItem>
              <SelectItem value="Custom" className="text-white hover:bg-gray-700">Custom</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Age Range */}
        <div className="space-y-3">
          <Label htmlFor="ageRange" className="text-white text-lg font-medium">
            Main Age Range *
          </Label>
          <Select value={formData.ageRange} onValueChange={(value) => updateFormData('ageRange', value)}>
            <SelectTrigger className="bg-white/10 border-white/20 text-white">
              <SelectValue placeholder="Select age range" />
            </SelectTrigger>
            <SelectContent className="bg-gray-800 border-gray-600">
              <SelectItem value="18–24" className="text-white hover:bg-gray-700">18–24</SelectItem>
              <SelectItem value="25–34" className="text-white hover:bg-gray-700">25–34</SelectItem>
              <SelectItem value="35–44" className="text-white hover:bg-gray-700">35–44</SelectItem>
              <SelectItem value="45–54" className="text-white hover:bg-gray-700">45–54</SelectItem>
              <SelectItem value="55+" className="text-white hover:bg-gray-700">55+</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Industry & Interests */}
      <div className="space-y-4">
        <Label className="text-white text-lg font-medium">
          Industry & Interests (Optional)
        </Label>
        <p className="text-gray-400 text-sm">
          What topics does your audience care about? (Maximum 3 selections)
        </p>
        
        <div className="flex flex-wrap gap-2">
          {industryOptions.map((industry) => (
            <Button
              key={industry}
              variant={formData.interests.includes(industry) ? "default" : "outline"}
              size="sm"
              onClick={() => handleInterestToggle(industry)}
              disabled={!formData.interests.includes(industry) && formData.interests.length >= 3}
              className={`${
                formData.interests.includes(industry)
                  ? 'bg-blue-500 text-white border-blue-500'
                  : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
              } ${(!formData.interests.includes(industry) && formData.interests.length >= 3) ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {industry}
            </Button>
          ))}
        </div>

        {/* Selected Interests */}
        {formData.interests.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4">
            {formData.interests.map((interest) => (
              <Badge key={interest} variant="secondary" className="bg-blue-500/20 text-blue-300 border-blue-500/30">
                {interest}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleInterestToggle(interest)}
                  className="ml-1 h-4 w-4 p-0 hover:bg-transparent"
                >
                  <X className="h-3 w-3" />
                </Button>
              </Badge>
            ))}
          </div>
        )}

        {/* Custom Interest Input */}
        {formData.interests.length < 3 && (
          <div className="space-y-2">
            <Input
              placeholder="Add custom interest and press Enter"
              className="bg-white/10 border-white/20 text-white placeholder-gray-400"
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  const target = e.target as HTMLInputElement;
                  handleCustomInterest(target.value);
                  target.value = '';
                }
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default AudienceStep;
