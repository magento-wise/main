
import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

interface CompanyInfoSectionProps {
  company: string;
  onCompanyChange: (value: string) => void;
}

export const CompanyInfoSection: React.FC<CompanyInfoSectionProps> = ({
  company,
  onCompanyChange
}) => {
  return (
    <div className="space-y-4">
      <Label htmlFor="company" className="text-white">Company/Organization Name</Label>
      <Input
        id="company"
        type="text"
        placeholder="Your Company Name"
        value={company}
        onChange={(e) => onCompanyChange(e.target.value)}
        className="bg-white/5 border-white/10 text-white placeholder:text-gray-400"
      />
    </div>
  );
};
