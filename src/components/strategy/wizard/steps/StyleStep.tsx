
import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { X } from 'lucide-react';
import { WizardFormData } from '../types/wizardTypes';

interface StyleStepProps {
  formData: WizardFormData;
  updateFormData: (field: keyof WizardFormData, value: any) => void;
}

const StyleStep: React.FC<StyleStepProps> = ({ formData, updateFormData }) => {
  const toneOptions = [
    {
      id: 'professional',
      title: 'Professional & authoritative',
      description: 'Expert advice with confidence'
    },
    {
      id: 'friendly',
      title: 'Friendly & conversational',
      description: 'Like talking to a good friend'
    },
    {
      id: 'authentic',
      title: 'Honest & authentic',
      description: 'Real, transparent, and genuine'
    },
    {
      id: 'creative',
      title: 'Creative & innovative',
      description: 'Fresh ideas and unique perspectives'
    },
    {
      id: 'inspiring',
      title: 'Inspiring & energetic',
      description: 'Motivational and uplifting'
    },
    {
      id: 'caring',
      title: 'Caring & supportive',
      description: 'Warm, understanding, and helpful'
    }
  ];

  const contentTypeOptions = [
    'Educational posts',
    'Professional tips',
    'Behind the scenes',
    'Trending topics',
    'Success stories',
    'Interactive content',
    'Product showcases',
    'Inspirational content'
  ];

  const handleContentTypeToggle = (type: string) => {
    const currentTypes = formData.contentTypes || [];
    if (currentTypes.includes(type)) {
      updateFormData('contentTypes', currentTypes.filter(t => t !== type));
    } else if (currentTypes.length < 5) {
      updateFormData('contentTypes', [...currentTypes, type]);
    }
  };

  return (
    <div className="space-y-8">
      {/* Content Tone */}
      <div className="space-y-4">
        <Label className="text-white text-lg font-medium">
          Content Tone *
        </Label>
        <p className="text-gray-400">
          How should your content sound and feel?
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {toneOptions.map((tone) => (
            <Card 
              key={tone.id}
              className={`cursor-pointer transition-all ${
                formData.contentTone === tone.title
                  ? 'bg-blue-500/20 border-blue-500 ring-2 ring-blue-500/50'
                  : 'bg-white/5 border-white/20 hover:bg-white/10'
              }`}
              onClick={() => updateFormData('contentTone', tone.title)}
            >
              <CardContent className="p-4">
                <div className="space-y-2">
                  <h3 className="font-semibold text-white">{tone.title}</h3>
                  <p className="text-gray-400 text-sm">{tone.description}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Content Types */}
      <div className="space-y-4">
        <Label className="text-white text-lg font-medium">
          Content Types *
        </Label>
        <p className="text-gray-400">
          What types of content should we create? (Select 2-5 types)
        </p>
        
        <div className="flex flex-wrap gap-2">
          {contentTypeOptions.map((type) => (
            <Button
              key={type}
              variant={formData.contentTypes.includes(type) ? "default" : "outline"}
              size="sm"
              onClick={() => handleContentTypeToggle(type)}
              disabled={!formData.contentTypes.includes(type) && formData.contentTypes.length >= 5}
              className={`${
                formData.contentTypes.includes(type)
                  ? 'bg-green-500 text-white border-green-500'
                  : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
              } ${(!formData.contentTypes.includes(type) && formData.contentTypes.length >= 5) ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {type}
            </Button>
          ))}
        </div>

        {/* Selected Content Types */}
        {formData.contentTypes.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4">
            {formData.contentTypes.map((type) => (
              <Badge key={type} variant="secondary" className="bg-green-500/20 text-green-300 border-green-500/30">
                {type}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleContentTypeToggle(type)}
                  className="ml-1 h-4 w-4 p-0 hover:bg-transparent"
                >
                  <X className="h-3 w-3" />
                </Button>
              </Badge>
            ))}
          </div>
        )}

        {formData.contentTypes.length < 2 && (
          <p className="text-yellow-400 text-sm">
            Please select at least 2 content types
          </p>
        )}
      </div>

      {/* Call-to-Action Style */}
      <div className="space-y-3">
        <Label htmlFor="ctaStyle" className="text-white text-lg font-medium">
          Call-to-Action Style (Optional)
        </Label>
        <p className="text-gray-400 text-sm">
          Preferred call-to-action phrases for your content
        </p>
        <Input
          id="ctaStyle"
          value={formData.ctaStyle}
          onChange={(e) => updateFormData('ctaStyle', e.target.value)}
          placeholder="e.g., Contact us, Learn more, Book consultation, Sign up today..."
          className="bg-white/10 border-white/20 text-white placeholder-gray-400"
          maxLength={100}
        />
        <p className="text-gray-400 text-sm">
          {formData.ctaStyle.length}/100 characters
        </p>
      </div>
    </div>
  );
};

export default StyleStep;
