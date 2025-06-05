
import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { FormValidation } from './FormValidation';
import { User } from '@supabase/supabase-js';

interface FormData {
  fullName: string;
  email: string;
}

interface SupportContactFieldsProps {
  formData: FormData;
  errors: Partial<FormData>;
  user: User | null;
  onFieldChange: (field: keyof FormData, value: string) => void;
}

export const SupportContactFields = ({
  formData,
  errors,
  user,
  onFieldChange
}: SupportContactFieldsProps) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-2">
        <Label htmlFor="fullName" className="text-white">Full Name *</Label>
        <Input
          id="fullName"
          type="text"
          value={formData.fullName}
          onChange={(e) => onFieldChange('fullName', e.target.value)}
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
          value={formData.email}
          onChange={(e) => onFieldChange('email', e.target.value)}
          placeholder="Enter your email address"
          className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
          disabled={!!user?.email}
        />
        <FormValidation error={errors.email} />
      </div>
    </div>
  );
};
