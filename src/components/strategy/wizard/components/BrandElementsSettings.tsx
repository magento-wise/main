
import React from 'react';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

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
    </div>
  );
};

export default BrandElementsSettings;
