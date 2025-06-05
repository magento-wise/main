
import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { FormValidation } from './FormValidation';

interface SupportContactInfoProps {
  fullName: string;
  email: string;
  onFullNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  errors: Record<string, string>;
  isEmailDisabled: boolean;
}

export const SupportContactInfo = ({
  fullName,
  email,
  onFullNameChange,
  onEmailChange,
  errors,
  isEmailDisabled
}: SupportContactInfoProps) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-2">
        <Label htmlFor="fullName" className="text-white">Full Name *</Label>
        <Input
          id="fullName"
          type="text"
          value={fullName}
          onChange={(e) => onFullNameChange(e.target.value)}
          placeholder="Enter your full name"
          className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
        />
        <FormValidation error={errors.fullName} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="email" className="text-white">Email Address *</Label>
        <Input
          id="email"
          type="email"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          placeholder="Enter your email address"
          className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
          disabled={isEmailDisabled}
        />
        <FormValidation error={errors.email} />
      </div>
    </div>
  );
};
