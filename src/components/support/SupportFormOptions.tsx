
import React from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface FormData {
  relatedFeature: string;
  accountType: string;
}

interface SupportFormOptionsProps {
  formData: FormData;
  onFieldChange: (field: keyof FormData, value: string) => void;
}

export const SupportFormOptions = ({
  formData,
  onFieldChange
}: SupportFormOptionsProps) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-2">
        <Label htmlFor="relatedFeature" className="text-white">Related Feature</Label>
        <Select value={formData.relatedFeature} onValueChange={(value) => onFieldChange('relatedFeature', value)}>
          <SelectTrigger className="bg-white/10 border-white/20 text-white">
            <SelectValue placeholder="Select feature..." />
          </SelectTrigger>
          <SelectContent className="bg-slate-800 border-white/20">
            <SelectItem value="dashboard">Dashboard</SelectItem>
            <SelectItem value="analytics">Analytics</SelectItem>
            <SelectItem value="articles">Articles</SelectItem>
            <SelectItem value="settings">Settings</SelectItem>
            <SelectItem value="api">API</SelectItem>
            <SelectItem value="integrations">Integrations</SelectItem>
            <SelectItem value="other">Other</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="accountType" className="text-white">Account Type</Label>
        <Select value={formData.accountType} onValueChange={(value) => onFieldChange('accountType', value)}>
          <SelectTrigger className="bg-white/10 border-white/20 text-white">
            <SelectValue placeholder="Select account type..." />
          </SelectTrigger>
          <SelectContent className="bg-slate-800 border-white/20">
            <SelectItem value="free">Free</SelectItem>
            <SelectItem value="starter">Starter</SelectItem>
            <SelectItem value="professional">Professional</SelectItem>
            <SelectItem value="enterprise">Enterprise</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};
