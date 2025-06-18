
import React from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent } from '@/components/ui/card';
import { WizardFormData } from '../types/wizardTypes';

interface PublishingStepProps {
  formData: WizardFormData;
  updateFormData: (field: keyof WizardFormData, value: any) => void;
}

const PublishingStep: React.FC<PublishingStepProps> = ({ formData, updateFormData }) => {
  const frequencyOptions = [
    { value: 'Once a week', description: 'Steady and sustainable' },
    { value: 'Twice a week', description: 'Good growth pace' },
    { value: 'Three times a week', description: 'Active presence' },
    { value: 'Daily', description: 'Maximum visibility' },
    { value: 'Custom schedule', description: 'You decide' }
  ];

  const qualityOptions = [
    { value: 'basic', label: 'Basic', description: 'Fast generation, good quality' },
    { value: 'standard', label: 'Standard', description: 'Balanced speed and quality' },
    { value: 'premium', label: 'Premium', description: 'Best quality, detailed content' }
  ];

  return (
    <div className="space-y-8">
      {/* Publishing Frequency */}
      <div className="space-y-4">
        <Label className="text-white text-lg font-medium">
          Publishing Frequency *
        </Label>
        <Select 
          value={formData.publishingFrequency} 
          onValueChange={(value) => updateFormData('publishingFrequency', value)}
        >
          <SelectTrigger className="bg-white/10 border-white/20 text-white">
            <SelectValue placeholder="Select frequency" />
          </SelectTrigger>
          <SelectContent className="z-50 bg-white border-gray-200 shadow-lg">
            {frequencyOptions.map((option) => (
              <SelectItem 
                key={option.value} 
                value={option.value} 
                className="text-gray-900 hover:bg-gray-100"
              >
                <div>
                  <div className="font-medium">{option.value}</div>
                  <div className="text-sm text-gray-600">{option.description}</div>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Approval Process */}
      <div className="space-y-4">
        <Label className="text-white text-lg font-medium">
          Approval Process *
        </Label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card 
            className={`cursor-pointer transition-all ${
              formData.approvalProcess === 'manual'
                ? 'bg-blue-500/20 border-blue-500 ring-2 ring-blue-500/50'
                : 'bg-white/5 border-white/20 hover:bg-white/10'
            }`}
            onClick={() => updateFormData('approvalProcess', 'manual')}
          >
            <CardContent className="p-4">
              <div className="space-y-2">
                <h3 className="font-semibold text-white">Manual Review</h3>
                <p className="text-gray-400 text-sm">I want to approve each post before publishing</p>
              </div>
            </CardContent>
          </Card>

          <Card 
            className={`cursor-pointer transition-all ${
              formData.approvalProcess === 'auto'
                ? 'bg-blue-500/20 border-blue-500 ring-2 ring-blue-500/50'
                : 'bg-white/5 border-white/20 hover:bg-white/10'
            }`}
            onClick={() => updateFormData('approvalProcess', 'auto')}
          >
            <CardContent className="p-4">
              <div className="space-y-2">
                <h3 className="font-semibold text-white">Auto-publish</h3>
                <p className="text-gray-400 text-sm">Publish approved content automatically</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Content Settings */}
      <div className="space-y-4">
        <Label className="text-white text-lg font-medium">
          Content Settings (Optional)
        </Label>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
            <div>
              <h4 className="text-white font-medium">SEO Optimization</h4>
              <p className="text-gray-400 text-sm">Improve search rankings</p>
            </div>
            <Switch
              checked={formData.seoOptimization}
              onCheckedChange={(checked) => updateFormData('seoOptimization', checked)}
            />
          </div>

          <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
            <div>
              <h4 className="text-white font-medium">Generate Featured Images</h4>
              <p className="text-gray-400 text-sm">Auto-create visuals</p>
            </div>
            <Switch
              checked={formData.featuredImages}
              onCheckedChange={(checked) => updateFormData('featuredImages', checked)}
            />
          </div>

          <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
            <div>
              <h4 className="text-white font-medium">Quality Check</h4>
              <p className="text-gray-400 text-sm">Extra review for quality</p>
            </div>
            <Switch
              checked={formData.qualityCheck}
              onCheckedChange={(checked) => updateFormData('qualityCheck', checked)}
            />
          </div>
        </div>
      </div>

      {/* Quality Level */}
      <div className="space-y-4">
        <Label className="text-white text-lg font-medium">
          Quality Level *
        </Label>
        <p className="text-gray-400">
          Higher quality = more detailed content, slower generation
        </p>
        <Select 
          value={formData.qualityLevel} 
          onValueChange={(value: 'basic' | 'standard' | 'premium') => updateFormData('qualityLevel', value)}
        >
          <SelectTrigger className="bg-white/10 border-white/20 text-white">
            <SelectValue placeholder="Select quality level" />
          </SelectTrigger>
          <SelectContent className="z-50 bg-white border-gray-200 shadow-lg">
            {qualityOptions.map((option) => (
              <SelectItem 
                key={option.value} 
                value={option.value} 
                className="text-gray-900 hover:bg-gray-100"
              >
                <div>
                  <div className="font-medium">{option.label}</div>
                  <div className="text-sm text-gray-600">{option.description}</div>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};

export default PublishingStep;
