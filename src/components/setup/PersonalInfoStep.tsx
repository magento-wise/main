
import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { SetupData } from '@/hooks/useSetupForm';

interface PersonalInfoStepProps {
  setupData: SetupData;
  onInputChange: (field: string, value: string) => void;
}

const PersonalInfoStep = ({ setupData, onInputChange }: PersonalInfoStepProps) => {
  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="fullName" className="text-white">Full Name *</Label>
        <Input
          id="fullName"
          value={setupData.fullName}
          onChange={(e) => onInputChange('fullName', e.target.value)}
          className="bg-white/10 border-white/20 text-white placeholder-gray-400"
          placeholder="Enter your full name"
        />
      </div>
      <div>
        <Label htmlFor="email" className="text-white">Email Address *</Label>
        <Input
          id="email"
          type="email"
          value={setupData.email}
          onChange={(e) => onInputChange('email', e.target.value)}
          className="bg-white/10 border-white/20 text-white placeholder-gray-400"
          placeholder="Enter your email address"
        />
      </div>
      <div>
        <Label htmlFor="company" className="text-white">Company Name *</Label>
        <Input
          id="company"
          value={setupData.company}
          onChange={(e) => onInputChange('company', e.target.value)}
          className="bg-white/10 border-white/20 text-white placeholder-gray-400"
          placeholder="Your company name"
        />
      </div>
    </div>
  );
};

export default PersonalInfoStep;
