
import React from 'react';
import { Image } from 'lucide-react';

interface DalleBannerStatusProps {
  generationStatus?: string;
  generatedImageUrl?: string | null;
  isGenerating: boolean;
}

const DalleBannerStatus: React.FC<DalleBannerStatusProps> = ({
  generationStatus,
  generatedImageUrl,
  isGenerating
}) => {
  return (
    <div className="space-y-4">
      {/* Status */}
      {generationStatus && (
        <div className="text-center text-gray-300 text-sm">
          {generationStatus}
        </div>
      )}

      {/* Generated Image Preview */}
      {generatedImageUrl && (
        <div className="border border-white/20 rounded-lg overflow-hidden">
          <img
            src={generatedImageUrl}
            alt="Generated banner"
            className="w-full h-auto"
            style={{ maxHeight: '400px', objectFit: 'contain' }}
          />
        </div>
      )}

      {!generatedImageUrl && !isGenerating && (
        <div className="border border-dashed border-white/20 rounded-lg p-8 text-center">
          <Image className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-400">
            Generated banner will appear here
          </p>
        </div>
      )}
    </div>
  );
};

export default DalleBannerStatus;
