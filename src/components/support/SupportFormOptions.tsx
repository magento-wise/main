
import React from 'react';
import { Clock } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormData, responseTimeEstimates } from './supportFormUtils';

interface SupportFormOptionsProps {
  formData: FormData;
  onFieldChange: (field: keyof FormData, value: string) => void;
}

export const SupportFormOptions = ({ formData, onFieldChange }: SupportFormOptionsProps) => {
  const estimatedResponseTime = responseTimeEstimates[formData.priority];

  return (
    <>
      {/* Related Feature */}
      <div className="space-y-2">
        <Label htmlFor="relatedFeature">Related Feature</Label>
        <Select value={formData.relatedFeature} onValueChange={(value) => onFieldChange('relatedFeature', value)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="general">General</SelectItem>
            <SelectItem value="content-creation">Content Creation</SelectItem>
            <SelectItem value="ai-tools">AI Tools</SelectItem>
            <SelectItem value="analytics">Analytics</SelectItem>
            <SelectItem value="social-publishing">Social Media Publishing</SelectItem>
            <SelectItem value="stock-analysis">Stock Analysis</SelectItem>
            <SelectItem value="dashboard">Dashboard</SelectItem>
            <SelectItem value="user-management">User Management</SelectItem>
            <SelectItem value="integrations">Integrations</SelectItem>
            <SelectItem value="mobile-app">Mobile App</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Priority with Response Time */}
      <div className="space-y-2">
        <Label htmlFor="priority">Priority Level</Label>
        <Select value={formData.priority} onValueChange={(value) => onFieldChange('priority', value)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="low">Low - General inquiry</SelectItem>
            <SelectItem value="medium">Medium - Regular support</SelectItem>
            <SelectItem value="high">High - Business impacting</SelectItem>
            <SelectItem value="urgent">Urgent - Critical issue</SelectItem>
          </SelectContent>
        </Select>
        {estimatedResponseTime && (
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Clock className="h-3 w-3" />
            <span>Estimated response time: {estimatedResponseTime}</span>
          </div>
        )}
      </div>
    </>
  );
};
