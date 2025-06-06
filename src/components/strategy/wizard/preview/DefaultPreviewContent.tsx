
import React from 'react';

interface DefaultPreviewContentProps {
  formData: any;
}

const DefaultPreviewContent: React.FC<DefaultPreviewContentProps> = ({ formData }) => {
  const { targetAudience, contentGoals, contentTone } = formData;

  return (
    <div className="text-center p-6">
      <h3 className="text-lg font-semibold mb-4 text-white">Content Preview</h3>
      <p className="text-gray-300 mb-6">
        Complete your content strategy to see a real-time sample post based on your audience, goals, and preferences.
      </p>
      <div className="space-y-2 text-left">
        <div className="flex items-center gap-2 text-gray-300">
          <span>🎯</span>
          <span>Posts tailored to your exact audience</span>
        </div>
        <div className="flex items-center gap-2 text-gray-300">
          <span>⚡️</span>
          <span>Extracted from trending video content</span>
        </div>
        <div className="flex items-center gap-2 text-gray-300">
          <span>🤖</span>
          <span>Generated and scheduled automatically</span>
        </div>
      </div>
    </div>
  );
};

export default DefaultPreviewContent;
