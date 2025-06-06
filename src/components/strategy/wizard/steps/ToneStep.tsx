
import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import TagSelector from '../TagSelector';

interface ToneStepProps {
  formData: any;
  updateFormData: (updates: any) => void;
}

const toneOptions = [
  'Professional & authoritative',
  'Friendly & conversational', 
  'Energetic & inspiring',
  'Honest & authentic',
  'Creative & innovative',
  'Caring & supportive'
];

const contentTypeTags = [
  'Educational posts', 'Inspirational content', 'Professional tips', 
  'Success stories', 'Interactive posts', 'Behind the scenes', 'Trending topics', 'Product showcases'
];

const ToneStep: React.FC<ToneStepProps> = ({ formData, updateFormData }) => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white mb-2">Tone & Preferences</h2>
        <p className="text-gray-300 mb-6">Set your content style and publishing preferences</p>
      </div>

      {/* Content Tone */}
      <div className="space-y-3">
        <Label className="text-white">Content Tone *</Label>
        <RadioGroup
          value={formData.contentTone}
          onValueChange={(value) => updateFormData({ contentTone: value })}
          className="grid grid-cols-1 md:grid-cols-2 gap-3"
        >
          {toneOptions.map((tone) => (
            <div key={tone} className="flex items-center space-x-2">
              <RadioGroupItem value={tone} id={tone} className="focus:ring-2 focus:ring-blue-500" />
              <Label htmlFor={tone} className="text-white cursor-pointer">
                {tone}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </div>

      {/* Content Types */}
      <div className="space-y-2">
        <Label className="text-white">Content Types</Label>
        <TagSelector
          predefinedTags={contentTypeTags}
          selectedTags={formData.contentTypes}
          onTagsChange={(tags) => updateFormData({ contentTypes: tags })}
        />
      </div>

      {/* Call to Action */}
      <div className="space-y-2">
        <Label className="text-white" htmlFor="callToAction">Call to Action</Label>
        <Input
          id="callToAction"
          value={formData.callToAction}
          onChange={(e) => updateFormData({ callToAction: e.target.value })}
          placeholder="e.g., Contact us, Learn more, Sign up..."
          className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:ring-2 focus:ring-blue-500"
          aria-describedby="callToAction-help"
        />
        <p id="callToAction-help" className="text-xs text-gray-500 mt-1">
          e.g., Contact us, Learn more, Sign up...
        </p>
      </div>
    </div>
  );
};

export default ToneStep;
