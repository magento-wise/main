
import React from 'react';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const BrandElementsSettings: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Elements to Avoid Section */}
      <div>
        <Label htmlFor="brand-elements" className="text-white">Elements to Avoid</Label>
        <Textarea
          id="brand-elements"
          placeholder="Describe any visual elements, colors, or styles to avoid..."
          className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
          rows={3}
        />
      </div>

      {/* Typography Preferences Section */}
      <div>
        <Label htmlFor="typography" className="text-white">Typography Preferences</Label>
        <Select defaultValue="modern">
          <SelectTrigger className="bg-white/10 border-white/20 text-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="z-50 bg-white border-gray-200 shadow-lg">
            <SelectItem value="modern" className="text-gray-900 hover:bg-gray-100">Modern Sans-serif</SelectItem>
            <SelectItem value="classic" className="text-gray-900 hover:bg-gray-100">Classic Serif</SelectItem>
            <SelectItem value="elegant" className="text-gray-900 hover:bg-gray-100">Elegant Script</SelectItem>
            <SelectItem value="bold" className="text-gray-900 hover:bg-gray-100">Bold Display</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};

export default BrandElementsSettings;
