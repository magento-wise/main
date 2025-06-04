
import React from 'react';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormValidation } from './FormValidation';
import { FormData } from './supportFormUtils';

interface SupportFormFieldsProps {
  formData: FormData;
  errors: Partial<FormData>;
  onFieldChange: (field: keyof FormData, value: string) => void;
}

export const SupportFormFields = ({ formData, errors, onFieldChange }: SupportFormFieldsProps) => {
  return (
    <>
      {/* Subject */}
      <div className="space-y-2">
        <Label htmlFor="subject">Subject *</Label>
        <Select value={formData.subject} onValueChange={(value) => onFieldChange('subject', value)}>
          <SelectTrigger>
            <SelectValue placeholder="Select a subject..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="technical">Technical Issue</SelectItem>
            <SelectItem value="billing">Billing Question</SelectItem>
            <SelectItem value="feature">Feature Request</SelectItem>
            <SelectItem value="account">Account Access Issue</SelectItem>
            <SelectItem value="integration">Integration Support</SelectItem>
            <SelectItem value="api">API Documentation</SelectItem>
            <SelectItem value="partnership">Partnership Inquiry</SelectItem>
            <SelectItem value="general">General Question</SelectItem>
            <SelectItem value="other">Other</SelectItem>
          </SelectContent>
        </Select>
        <FormValidation error={errors.subject} />
      </div>

      {/* Message */}
      <div className="space-y-2">
        <Label htmlFor="message">Message *</Label>
        <Textarea
          id="message"
          placeholder="Please describe your question or issue in detail..."
          rows={5}
          value={formData.message}
          onChange={(e) => onFieldChange('message', e.target.value)}
          className="resize-none"
        />
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>{formData.message.length} characters</span>
          <FormValidation error={errors.message} />
        </div>
      </div>
    </>
  );
};
