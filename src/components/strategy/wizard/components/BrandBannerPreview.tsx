
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Eye, Palette } from 'lucide-react';

interface Strategy {
  brandColors: {
    primary: string;
    secondary: string;
    accent?: string;
  };
  visualStyle: string;
}

interface BrandBannerPreviewProps {
  strategy: Strategy;
}

const BrandBannerPreview: React.FC<BrandBannerPreviewProps> = ({ strategy }) => {
  const { brandColors, visualStyle } = strategy;
  
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10 mb-6">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Eye className="w-5 h-5 mr-2" />
          Banner Preview
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Banner Preview */}
          <div 
            className="aspect-[1200/630] rounded-lg border border-white/20 flex items-center justify-center relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, ${brandColors.primary || '#0066CC'}, ${brandColors.secondary || '#FF6600'})`
            }}
          >
            <div className="text-center text-white">
              <h3 className="text-2xl font-bold mb-2">Your Post Title</h3>
              <p className="text-lg opacity-90">Short and engaging description</p>
            </div>
            
            {/* Logo placeholder */}
            <div className="absolute bottom-4 right-4 w-16 h-16 bg-white/20 rounded-lg flex items-center justify-center">
              <Palette className="w-8 h-8 text-white/80" />
            </div>
          </div>

          {/* Preview Info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="bg-white/5 rounded-lg p-3">
              <div className="text-white font-medium mb-1">Primary Color</div>
              <div className="flex items-center gap-2">
                <div 
                  className="w-4 h-4 rounded border border-white/20"
                  style={{ backgroundColor: brandColors.primary || '#0066CC' }}
                />
                <span className="text-gray-300">{brandColors.primary || '#0066CC'}</span>
              </div>
            </div>
            
            <div className="bg-white/5 rounded-lg p-3">
              <div className="text-white font-medium mb-1">Secondary Color</div>
              <div className="flex items-center gap-2">
                <div 
                  className="w-4 h-4 rounded border border-white/20"
                  style={{ backgroundColor: brandColors.secondary || '#FF6600' }}
                />
                <span className="text-gray-300">{brandColors.secondary || '#FF6600'}</span>
              </div>
            </div>
            
            <div className="bg-white/5 rounded-lg p-3">
              <div className="text-white font-medium mb-1">Design Style</div>
              <span className="text-gray-300">{visualStyle || 'Professional'}</span>
            </div>
          </div>

          {/* Banner Variations */}
          <div className="mt-6">
            <h4 className="text-white font-medium mb-3">Banner Variations</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Variation 1 - Gradient */}
              <div 
                className="aspect-video rounded-lg border border-white/20 flex items-center justify-center text-white text-sm"
                style={{
                  background: `linear-gradient(45deg, ${brandColors.primary || '#0066CC'}, ${brandColors.secondary || '#FF6600'})`
                }}
              >
                Diagonal Gradient
              </div>
              
              {/* Variation 2 - Split */}
              <div className="aspect-video rounded-lg border border-white/20 flex overflow-hidden">
                <div 
                  className="flex-1 flex items-center justify-center text-white text-sm"
                  style={{ backgroundColor: brandColors.primary || '#0066CC' }}
                >
                  Primary Color
                </div>
                <div 
                  className="flex-1 flex items-center justify-center text-white text-sm"
                  style={{ backgroundColor: brandColors.secondary || '#FF6600' }}
                >
                  Secondary Color
                </div>
              </div>
            </div>
          </div>

          <div className="text-xs text-gray-400 mt-4">
            💡 Banners are automatically created for each post based on your settings
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default BrandBannerPreview;
