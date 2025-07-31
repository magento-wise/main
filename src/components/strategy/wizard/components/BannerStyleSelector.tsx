
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Upload, Palette, Image, Eye } from 'lucide-react';

interface BannerStyleSelectorProps {
  selectedStyle: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl: string;
  onStyleChange: (style: string) => void;
  onPrimaryColorChange: (color: string) => void;
  onSecondaryColorChange: (color: string) => void;
  onLogoUpload: (file: File) => void;
}

const bannerStyles = [
  { id: 'modern', name: 'Modern', preview: '/placeholder.svg' },
  { id: 'bold', name: 'Bold', preview: '/placeholder.svg' },
  { id: 'classic', name: 'Classic', preview: '/placeholder.svg' },
  { id: 'playful', name: 'Playful', preview: '/placeholder.svg' },
  { id: 'tech', name: 'Tech', preview: '/placeholder.svg' },
  { id: 'organic', name: 'Organic', preview: '/placeholder.svg' }
];

const BannerStyleSelector: React.FC<BannerStyleSelectorProps> = ({
  selectedStyle,
  primaryColor,
  secondaryColor,
  logoUrl,
  onStyleChange,
  onPrimaryColorChange,
  onSecondaryColorChange,
  onLogoUpload
}) => {
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onLogoUpload(file);
      
      // Create preview URL
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviewImage(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-xl font-semibold text-white mb-2 flex items-center justify-center">
          <Palette className="h-4 w-4 inline mr-1" />
          Choose Your Banner Style
        </h3>
        <p className="text-gray-300 mb-4">Customize the look of your banners</p>
        <p className="text-sm text-gray-400">
          We generate and attach banners to your posts automatically. To make sure they match your brand, 
          please select your preferred visual style, add your brand colors, and upload your logo.
        </p>
      </div>

      {/* Banner Style Selection Grid */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white text-lg">Select Banner Style</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {bannerStyles.map((style) => (
              <div
                key={style.id}
                className={`relative rounded-lg border-2 transition-all cursor-pointer ${
                  selectedStyle === style.id
                    ? 'border-purple-500 bg-purple-500/20'
                    : 'border-white/20 hover:border-white/40'
                }`}
                onClick={() => onStyleChange(style.id)}
              >
                <div className="aspect-video bg-gray-700 rounded-t-lg flex items-center justify-center">
                  <Image className="w-8 h-8 text-gray-400" />
                </div>
                <div className="p-3 text-center">
                  <p className="text-white font-medium">{style.name}</p>
                  <Button
                    size="sm"
                    className={`mt-2 w-full ${
                      selectedStyle === style.id
                        ? 'bg-purple-600 hover:bg-purple-700'
                        : 'bg-white/10 hover:bg-white/20'
                    }`}
                  >
                    {selectedStyle === style.id ? 'Selected' : 'Use this style'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Live Preview */}
      {selectedStyle && (
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white text-lg flex items-center">
              <Eye className="w-5 h-5 mr-2" />
              Here's a preview of your banner style
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div 
              className="aspect-[1200/630] bg-gradient-to-r rounded-lg border border-white/20 flex items-center justify-center relative overflow-hidden"
              style={{
                background: primaryColor ? `linear-gradient(135deg, ${primaryColor}, ${secondaryColor || '#666'})` : 'linear-gradient(135deg, #6366f1, #8b5cf6)'
              }}
            >
              <div className="text-white text-xl font-bold">Sample Banner Preview</div>
              {previewImage && (
                <img 
                  src={previewImage} 
                  alt="Logo" 
                  className="absolute bottom-4 right-4 h-8 w-auto max-w-24 object-contain opacity-80"
                />
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Brand Colors */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white text-lg">Brand Colors</CardTitle>
          <CardDescription className="text-gray-300">
            Choose colors that represent your brand
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-white">Primary Brand Color</Label>
              <div className="flex items-center space-x-2">
                <Input
                  type="color"
                  value={primaryColor}
                  onChange={(e) => onPrimaryColorChange(e.target.value)}
                  className="w-12 h-10 p-1 bg-white/10 border-white/20"
                />
                <Input
                  type="text"
                  value={primaryColor}
                  onChange={(e) => onPrimaryColorChange(e.target.value)}
                  placeholder="#6366f1"
                  className="bg-white/10 border-white/20 text-white"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label className="text-white">Secondary Brand Color</Label>
              <div className="flex items-center space-x-2">
                <Input
                  type="color"
                  value={secondaryColor}
                  onChange={(e) => onSecondaryColorChange(e.target.value)}
                  className="w-12 h-10 p-1 bg-white/10 border-white/20"
                />
                <Input
                  type="text"
                  value={secondaryColor}
                  onChange={(e) => onSecondaryColorChange(e.target.value)}
                  placeholder="#8b5cf6"
                  className="bg-white/10 border-white/20 text-white"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Logo Upload */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white text-lg">Logo Upload (Optional)</CardTitle>
          <CardDescription className="text-gray-300">
            Upload your logo to be included in the banners
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="border-2 border-dashed border-white/20 rounded-lg p-6 text-center">
              <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="text-white mb-2">Drop your logo here or click to upload</p>
              <p className="text-sm text-gray-400 mb-4">PNG, SVG, or JPG (Max 5MB)</p>
              <input
                type="file"
                id="logo-upload"
                accept=".png,.svg,.jpg,.jpeg"
                onChange={handleFileUpload}
                className="hidden"
              />
              <Button
                onClick={() => document.getElementById('logo-upload')?.click()}
                className="bg-purple-600 hover:bg-purple-700 text-white"
              >
                Choose File
              </Button>
            </div>
            
            {previewImage && (
              <div className="flex items-center space-x-3 p-3 bg-white/5 rounded-lg">
                <img src={previewImage} alt="Logo preview" className="w-12 h-12 object-contain" />
                <div>
                  <p className="text-white font-medium">Logo uploaded successfully</p>
                  <p className="text-sm text-gray-400">This will appear on your banners</p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default BannerStyleSelector;
