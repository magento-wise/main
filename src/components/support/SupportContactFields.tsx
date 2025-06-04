
import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { FormValidation } from './FormValidation';
import { FormData } from './supportFormUtils';

interface SupportContactFieldsProps {
  formData: FormData;
  errors: Partial<FormData>;
  user: any;
  onFieldChange: (field: keyof FormData, value: string) => void;
}

export const SupportContactFields = ({ formData, errors, user, onFieldChange }: SupportContactFieldsProps) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Email */}
      <div className="space-y-2">
        <Label htmlFor="email">Email {!user && '*'}</Label>
        <Input
          id="email"
          type="email"
          placeholder="your.email@example.com"
          value={formData.email}
          onChange={(e) => onFieldChange('email', e.target.value)}
          disabled={!!user}
        />
        <FormValidation error={errors.email} />
      </div>

      {/* Full Name */}
      <div className="space-y-2">
        <Label htmlFor="fullName">Full Name</Label>
        <Input
          id="fullName"
          type="text"
          placeholder="Full name (optional)"
          value={formData.fullName}
          onChange={(e) => onFieldChange('fullName', e.target.value)}
        />
      </div>
    </div>
  );
};
