
import React from 'react';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { FormValidation } from './FormValidation';

interface SupportMessageFieldProps {
  message: string;
  onMessageChange: (value: string) => void;
  errors: Record<string, string>;
}

export const SupportMessageField = ({
  message,
  onMessageChange,
  errors
}: SupportMessageFieldProps) => {
  return (
    <div className="space-y-2">
      <Label htmlFor="message" className="text-white">Message *</Label>
      <Textarea
        id="message"
        value={message}
        onChange={(e) => onMessageChange(e.target.value)}
        placeholder="Describe your issue in detail..."
        rows={6}
        className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
      />
      <FormValidation error={errors.message} />
      <p className="text-xs text-gray-400">Minimum 10 characters required</p>
    </div>
  );
};
