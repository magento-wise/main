
import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import PhoneInput from '@/components/PhoneInput';
import { SetupData } from '@/hooks/useSetupForm';

interface PersonalInfoStepProps {
  setupData: SetupData;
  onInputChange: (field: string, value: string) => void;
}

const PersonalInfoStep = ({ setupData, onInputChange }: PersonalInfoStepProps) => {
  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="phone" className="text-white">Phone Number *</Label>
        <PhoneInput
          value={setupData.phone}
          onChange={(value) => onInputChange('phone', value)}
          className="bg-white/10 border-white/20 text-white placeholder-gray-400"
          placeholder="Enter your phone number"
        />
      </div>
      <div>
        <Label htmlFor="company" className="text-white">Company Name</Label>
        <Input
          id="company"
          value={setupData.company}
          onChange={(e) => onInputChange('company', e.target.value)}
          className="bg-white/10 border-white/20 text-white placeholder-gray-400"
          placeholder="Your company name (optional)"
        />
      </div>
      <div>
        <Label htmlFor="industry" className="text-white">Industry/Business Field *</Label>
        <Select onValueChange={(value) => onInputChange('industry', value)}>
          <SelectTrigger className="bg-white/10 border-white/20 text-white">
            <SelectValue placeholder="Select your industry" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="technology">Technology</SelectItem>
            <SelectItem value="finance">Finance</SelectItem>
            <SelectItem value="healthcare">Healthcare</SelectItem>
            <SelectItem value="education">Education</SelectItem>
            <SelectItem value="retail">Retail</SelectItem>
            <SelectItem value="other">Other</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="websiteUrl" className="text-white">Existing Website URL</Label>
        <Input
          id="websiteUrl"
          value={setupData.websiteUrl}
          onChange={(e) => onInputChange('websiteUrl', e.target.value)}
          className="bg-white/10 border-white/20 text-white placeholder-gray-400"
          placeholder="https://yourwebsite.com (optional)"
        />
      </div>
    </div>
  );
};

export default PersonalInfoStep;
