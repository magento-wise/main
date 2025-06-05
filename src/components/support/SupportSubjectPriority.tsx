
import React from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormValidation } from './FormValidation';

interface SupportSubjectPriorityProps {
  subject: string;
  priority: string;
  onSubjectChange: (value: string) => void;
  onPriorityChange: (value: string) => void;
  errors: Record<string, string>;
}

export const SupportSubjectPriority = ({
  subject,
  priority,
  onSubjectChange,
  onPriorityChange,
  errors
}: SupportSubjectPriorityProps) => {
  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="subject" className="text-white">Subject *</Label>
        <Select value={subject} onValueChange={onSubjectChange}>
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
        <Select value={priority} onValueChange={onPriorityChange}>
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
    </>
  );
};
