
import React from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { FormValidation } from './FormValidation';

interface FormData {
  subject: string;
  message: string;
  priority: string;
}

interface SupportFormFieldsProps {
  formData: FormData;
  errors: Partial<FormData>;
  onFieldChange: (field: keyof FormData, value: string) => void;
}

export const SupportFormFields = ({
  formData,
  errors,
  onFieldChange
}: SupportFormFieldsProps) => {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="subject" className="text-white">Subject *</Label>
        <Select value={formData.subject} onValueChange={(value) => onFieldChange('subject', value)}>
          <SelectTrigger className="bg-white/10 border-white/20 text-white">
            <SelectValue placeholder="Select a subject..." />
          </SelectTrigger>
          <SelectContent className="bg-slate-800 border-white/20">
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

      <div className="space-y-2">
        <Label htmlFor="priority" className="text-white">Priority</Label>
        <Select value={formData.priority} onValueChange={(value) => onFieldChange('priority', value)}>
          <SelectTrigger className="bg-white/10 border-white/20 text-white">
            <SelectValue placeholder="Select priority" />
          </SelectTrigger>
          <SelectContent className="bg-slate-800 border-white/20">
            <SelectItem value="low">Low</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="high">High</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="message" className="text-white">Message *</Label>
        <Textarea
          id="message"
          value={formData.message}
          onChange={(e) => onFieldChange('message', e.target.value)}
          placeholder="Describe your issue in detail..."
          rows={6}
          className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
        />
        <FormValidation error={errors.message} />
        <p className="text-xs text-gray-400">Minimum 10 characters required</p>
      </div>
    </div>
  );
};
