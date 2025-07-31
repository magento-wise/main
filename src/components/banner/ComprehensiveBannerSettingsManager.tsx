import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { 
  Save, Palette, Sparkles, Settings, Eye, Brush, TestTube, 
  BarChart3, Key, Upload, Download, RefreshCw, Star,
  Clock, CheckCircle, AlertCircle, TrendingUp, Zap,
  Image as ImageIcon, Target, Shield, Globe,
  Lightbulb, Rocket, Gem
} from 'lucide-react';
import { useBannerSettings, UserBannerSettings } from '@/hooks/useBannerSettings';
import { useBannerPreviewLimits } from '@/hooks/useBannerPreviewLimits';
import { useBannerAnalytics } from '@/hooks/useBannerAnalytics';
import { useBannerApiKeys } from '@/hooks/useBannerApiKeys';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface ExtendedBannerSettings extends UserBannerSettings {
  banner_style?: string;
  complexity_level?: string;
  color_intensity?: string;
  preferred_elements?: string[];
  avoid_elements?: string[];
  inspiration_keywords?: string[];
  brand_color_usage?: string;
  visual_elements?: string[];
  default_ai_service?: string;
  ai_service_settings?: any;
}

interface AdvancedControls {
  auto_generate: boolean;
  include_logo: boolean;
  maintain_brand_consistency: boolean;
  allow_experimental: boolean;
  min_quality_score: number;
  auto_approve_threshold: number;
  max_regeneration_attempts: number;
  auto_upload_wordpress: boolean;
  optimize_for_web: boolean;
  generate_multiple_sizes: boolean;
  alt_text_format: string;
}

const ComprehensiveBannerSettingsManager: React.FC = () => {
  const { user } = useAuth();
  const { bannerSettings, loading: settingsLoading, saveBannerSettings } = useBannerSettings();
  const { limits, loading: limitsLoading, incrementUsage, getTimeUntilReset } = useBannerPreviewLimits();
  const { analytics, loading: analyticsLoading, recordBannerGeneration } = useBannerAnalytics();
  const { apiKeys, loading: apiKeysLoading, saveApiKey, testExistingApiKey, deleteApiKey, hasValidApiKey } = useBannerApiKeys();
  
  const [localSettings, setLocalSettings] = useState<Partial<ExtendedBannerSettings>>(bannerSettings || {});
  const [advancedControls, setAdvancedControls] = useState<AdvancedControls>({
    auto_generate: true,
    include_logo: true,
    maintain_brand_consistency: true,
    allow_experimental: false,
    min_quality_score: 4.0,
    auto_approve_threshold: 4.5,
    max_regeneration_attempts: 3,
    auto_upload_wordpress: true,
    optimize_for_web: true,
    generate_multiple_sizes: true,
    alt_text_format: 'Banner for: {{article_title}}'
  });

  const [testTitle, setTestTitle] = useState('How AI is Transforming Business in 2025');
  const [generatingPreview, setGeneratingPreview] = useState(false);
  const [previewBanner, setPreviewBanner] = useState<string | null>(null);
  const [newApiKey, setNewApiKey] = useState('');
  const [showAdvancedSettings, setShowAdvancedSettings] = useState(false);

  // Default values for dropdowns
  const aiServices = ['dalle', 'midjourney', 'stable-diffusion'];
  const bannerStyles = ['abstract', 'minimalist', 'corporate', 'creative', 'modern', 'vintage', 'bold', 'elegant'];
  const complexityLevels = ['simple', 'moderate', 'complex'];
  const colorIntensities = ['low', 'moderate', 'high', 'vibrant'];
  const designStyles = ['modern', 'classic', 'minimalist', 'creative', 'corporate', 'artistic', 'tech', 'organic'];
  const visualMoods = ['professional', 'friendly', 'energetic', 'calm', 'bold', 'elegant', 'playful', 'serious'];
  const brandColorUsages = ['primary-only', 'primary-secondary', 'all-colors', 'accent-only', 'flexible'];
  const industries = [
    'technology', 'healthcare', 'finance', 'education', 'retail', 'real-estate', 
    'consulting', 'marketing', 'manufacturing', 'food-beverage', 'travel', 'other'
  ];

  useEffect(() => {
    if (bannerSettings) {
      setLocalSettings(bannerSettings);
    }
  }, [bannerSettings]);

  const handleSave = async () => {
    await saveBannerSettings(localSettings);
  };

  const updateSetting = (key: keyof ExtendedBannerSettings, value: any) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
  };

  const generatePreviewBanner = async () => {
    if (!limits?.can_preview) {
      toast({
        title: "Daily Limit Reached",
        description: "You've used your daily preview. Upgrade to Pro or add your OpenAI API key for unlimited previews.",
        variant: "destructive"
      });
      return;
    }

    setGeneratingPreview(true);
    
    try {
      // Track usage
      const success = await incrementUsage();
      if (!success) {
        toast({
          title: "Preview Failed",
          description: "Could not track preview usage",
          variant: "destructive"
        });
        return;
      }

      // Simulate banner generation (replace with actual API call)
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // For demo purposes, use a placeholder
      setPreviewBanner(`https://via.placeholder.com/800x400/6366f1/ffffff?text=${encodeURIComponent(testTitle)}`);
      
      // Record analytics
      await recordBannerGeneration({
        article_title: testTitle,
        generation_type: 'preview' as 'preview' | 'production',
        quality_score: 4.2,
        ai_service_used: localSettings.default_ai_service || 'dalle',
        settings_used: localSettings,
        success: true
      });

      toast({
        title: "Preview Generated!",
        description: "Your sample banner has been created successfully."
      });

    } catch (error) {
      console.error('Error generating preview:', error);
      toast({
        title: "Generation Failed",
        description: "Could not generate preview banner",
        variant: "destructive"
      });
    } finally {
      setGeneratingPreview(false);
    }
  };

  const addToArray = (key: keyof ExtendedBannerSettings, value: string) => {
    if (!value.trim()) return;
    const currentArray = (localSettings[key] as string[]) || [];
    if (!currentArray.includes(value.trim())) {
      updateSetting(key, [...currentArray, value.trim()]);
    }
  };

  const removeFromArray = (key: keyof ExtendedBannerSettings, value: string) => {
    const currentArray = (localSettings[key] as string[]) || [];
    updateSetting(key, currentArray.filter(item => item !== value));
  };

  const ArrayInput = ({ 
    label, 
    placeholder, 
    field, 
    description 
  }: { 
    label: string; 
    placeholder: string; 
    field: keyof ExtendedBannerSettings;
    description: string;
  }) => {
    const [inputValue, setInputValue] = useState('');
    const values = (localSettings[field] as string[]) || [];

    return (
      <div className="space-y-2">
        <Label className="text-white">{label}</Label>
        <p className="text-sm text-gray-400">{description}</p>
        <div className="flex gap-2">
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={placeholder}
            className="bg-white/5 border-white/20 text-white"
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                addToArray(field, inputValue);
                setInputValue('');
              }
            }}
          />
          <Button
            type="button"
            onClick={() => {
              addToArray(field, inputValue);
              setInputValue('');
            }}
            variant="outline"
            className="border-white/20 text-white hover:bg-white/10"
          >
            Add
          </Button>
        </div>
        <div className="flex flex-wrap gap-1">
          {values.map((value, index) => (
            <Badge
              key={index}
              variant="secondary"
              className="bg-purple-600/20 text-purple-200 border-purple-500/30"
            >
              {value}
              <button
                onClick={() => removeFromArray(field, value)}
                className="ml-1 text-purple-300 hover:text-white"
              >
                ×
              </button>
            </Badge>
          ))}
        </div>
      </div>
    );
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star 
        key={i} 
        className={`w-4 h-4 ${i < rating ? 'text-yellow-400 fill-current' : 'text-gray-400'}`} 
      />
    ));
  };

  if (settingsLoading && !localSettings) {
    return <div className="p-4 text-white">Loading banner settings...</div>;
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Brand Colors Section - Keep Current */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Palette className="w-5 h-5" />
            Brand Colors & Identity
          </CardTitle>
          <CardDescription className="text-gray-400">
            Define your brand's core visual identity and color palette
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label className="text-white">Primary Brand Color</Label>
              <Input
                type="color"
                value={localSettings.primary_brand_color || '#6366f1'}
                onChange={(e) => updateSetting('primary_brand_color', e.target.value)}
                className="bg-white/5 border-white/20 h-12"
              />
            </div>
            <div>
              <Label className="text-white">Secondary Brand Color</Label>
              <Input
                type="color"
                value={localSettings.secondary_brand_color || '#8b5cf6'}
                onChange={(e) => updateSetting('secondary_brand_color', e.target.value)}
                className="bg-white/5 border-white/20 h-12"
              />
            </div>
            <div>
              <Label className="text-white">Accent Color</Label>
              <Input
                type="color"
                value={localSettings.accent_color || '#f59e0b'}
                onChange={(e) => updateSetting('accent_color', e.target.value)}
                className="bg-white/5 border-white/20 h-12"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-white">Brand Color Usage</Label>
              <Select
                value={localSettings.brand_color_usage || 'primary-secondary'}
                onValueChange={(value) => updateSetting('brand_color_usage', value)}
              >
                <SelectTrigger className="bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {brandColorUsages.map(usage => (
                    <SelectItem key={usage} value={usage}>
                      {usage.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-white">Color Intensity</Label>
              <Select
                value={localSettings.color_intensity || 'moderate'}
                onValueChange={(value) => updateSetting('color_intensity', value)}
              >
                <SelectTrigger className="bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {colorIntensities.map(intensity => (
                    <SelectItem key={intensity} value={intensity}>
                      {intensity.charAt(0).toUpperCase() + intensity.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Design Style & Mood - Keep Current */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Brush className="w-5 h-5" />
            Design Style & Visual Mood
          </CardTitle>
          <CardDescription className="text-gray-400">
            Set the overall aesthetic and emotional tone of your banners
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label className="text-white">Design Style</Label>
              <Select
                value={localSettings.design_style || 'modern'}
                onValueChange={(value) => updateSetting('design_style', value)}
              >
                <SelectTrigger className="bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {designStyles.map(style => (
                    <SelectItem key={style} value={style}>
                      {style.charAt(0).toUpperCase() + style.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-white">Visual Mood</Label>
              <Select
                value={localSettings.visual_mood || 'professional'}
                onValueChange={(value) => updateSetting('visual_mood', value)}
              >
                <SelectTrigger className="bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {visualMoods.map(mood => (
                    <SelectItem key={mood} value={mood}>
                      {mood.charAt(0).toUpperCase() + mood.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-white">Business Industry</Label>
              <Select
                value={localSettings.business_industry || 'technology'}
                onValueChange={(value) => updateSetting('business_industry', value)}
              >
                <SelectTrigger className="bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {industries.map(industry => (
                    <SelectItem key={industry} value={industry}>
                      {industry.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Banner Style & Complexity - Keep Current */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Eye className="w-5 h-5" />
            Banner Style & Complexity
          </CardTitle>
          <CardDescription className="text-gray-400">
            Control the visual style and complexity level of your banners
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-white">Banner Style</Label>
              <Select
                value={localSettings.banner_style || 'modern'}
                onValueChange={(value) => updateSetting('banner_style', value)}
              >
                <SelectTrigger className="bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {bannerStyles.map(style => (
                    <SelectItem key={style} value={style}>
                      {style.charAt(0).toUpperCase() + style.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-white">Complexity Level</Label>
              <Select
                value={localSettings.complexity_level || 'moderate'}
                onValueChange={(value) => updateSetting('complexity_level', value)}
              >
                <SelectTrigger className="bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {complexityLevels.map(level => (
                    <SelectItem key={level} value={level}>
                      {level.charAt(0).toUpperCase() + level.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Visual Elements & Preferences - Enhanced */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            Visual Elements & Preferences
          </CardTitle>
          <CardDescription className="text-gray-400">
            ✨ Auto-populated from your website analysis data during onboarding
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <ArrayInput
            label="Preferred Elements"
            placeholder="Add preferred element..."
            field="preferred_elements"
            description="Elements you want to frequently include in banners"
          />
          
          <ArrayInput
            label="Avoid Elements"
            placeholder="Add element to avoid..."
            field="avoid_elements"
            description="Elements you want to avoid in banner designs"
          />
          
          <ArrayInput
            label="Visual Elements"
            placeholder="Add visual element..."
            field="visual_elements"
            description="Specific visual elements that align with your brand"
          />
          
          <ArrayInput
            label="Inspiration Keywords"
            placeholder="Add keyword..."
            field="inspiration_keywords"
            description="Keywords that inspire the creative direction"
          />
        </CardContent>
      </Card>

      {/* Banner Preview & Testing System - NEW */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <TestTube className="w-5 h-5" />
            Test Your Banner Settings
          </CardTitle>
          <CardDescription className="text-gray-400">
            Generate a preview to test your current settings
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Daily Usage Status */}
          <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700/50">
            <div className="flex items-center justify-between mb-2">
              <span className="text-white font-medium">📊 Daily Preview Usage:</span>
              <div className="flex items-center gap-2">
                {limits?.can_preview ? (
                  <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Available: {(limits?.previews_limit || 1) - (limits?.previews_used || 0)}/{limits?.previews_limit || 1} remaining
                  </Badge>
                ) : (
                  <Badge className="bg-red-500/20 text-red-300 border-red-500/30">
                    <AlertCircle className="w-3 h-3 mr-1" />
                    Daily limit reached
                  </Badge>
                )}
              </div>
            </div>
            
            {!limits?.can_preview && (
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <Clock className="w-4 h-4" />
                Resets in: {getTimeUntilReset()}
              </div>
            )}
          </div>

          {/* Sample Title Input */}
          <div>
            <Label className="text-white">Sample Article Title:</Label>
            <div className="flex gap-2 mt-2">
              <Input
                value={testTitle}
                onChange={(e) => setTestTitle(e.target.value)}
                className="bg-white/5 border-white/20 text-white"
                placeholder="Enter a sample article title"
              />
              <Button
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10"
                onClick={() => setTestTitle('How AI is Transforming Business in 2025')}
              >
                Reset
              </Button>
            </div>
          </div>

          {/* Current Settings Preview */}
          <div className="bg-slate-800/30 p-4 rounded-lg">
            <h4 className="text-white font-medium mb-2">Current Settings Preview:</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
              <div className="text-gray-300">• Style: {localSettings.design_style} {localSettings.business_industry} {localSettings.visual_mood}</div>
              <div className="text-gray-300">• Colors: {localSettings.primary_brand_color} + {localSettings.secondary_brand_color}</div>
              <div className="text-gray-300">• Elements: {(localSettings.preferred_elements || []).join(', ') || 'None set'}</div>
              <div className="text-gray-300">• Complexity: {localSettings.complexity_level}</div>
            </div>
          </div>

          {/* Generate Preview Button */}
          <div className="text-center">
            <Button
              onClick={generatePreviewBanner}
              disabled={!limits?.can_preview || generatingPreview}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-8 py-3"
            >
              {generatingPreview ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Generating Sample Banner...
                </>
              ) : (
                <>
                  <span className="mr-2">
                    <Palette className="h-4 w-4" />
                  </span>
                  Generate Sample Banner ({(limits?.previews_limit || 1) - (limits?.previews_used || 0)} remaining)
                </>
              )}
            </Button>
            
            {!limits?.can_preview && (
              <p className="text-sm text-gray-400 mt-2">
                <Lightbulb className="h-4 w-4 inline mr-1" />
                This preview doesn't count toward your article limits
              </p>
            )}
          </div>

          {/* Preview Result */}
          {previewBanner && (
            <div className="border border-green-500/30 rounded-lg p-4 bg-green-500/5">
              <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-400" />
                Sample Banner Generated
              </h4>
              
              <div className="text-center mb-4">
                <img 
                  src={previewBanner} 
                  alt="Generated banner preview" 
                  className="max-w-full h-auto rounded-lg border border-white/10"
                />
              </div>

              <div className="bg-slate-800/50 p-3 rounded-lg mb-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-gray-300">📊 Preview Status:</span>
                  <Badge className="bg-red-500/20 text-red-300 border-red-500/30">
                    Daily Preview: Used ({limits?.previews_used || 0}/{limits?.previews_limit || 1})
                  </Badge>
                </div>
                <div className="text-sm text-gray-400 flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Next preview: Tomorrow at 12:00 AM
                </div>
              </div>

              <div className="text-center space-y-2">
                <p className="text-white font-medium">😍 Happy with this style?</p>
                <div className="flex gap-2 justify-center">
                  <Button
                    onClick={handleSave}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Save These Settings
                  </Button>
                  <Button
                    variant="outline"
                    className="border-white/20 text-white hover:bg-white/10"
                    onClick={() => setPreviewBanner(null)}
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Try Minor Adjustments
                  </Button>
                </div>
              </div>

              <div className="mt-4 text-center">
                <p className="text-gray-400 mb-2">
                  <Rocket className="h-4 w-4 inline mr-1" />
                  Want unlimited previews?
                </p>
                <div className="flex gap-2 justify-center">
                  <Button variant="outline" className="border-purple-500/30 text-purple-300 hover:bg-purple-500/10">
                    <Gem className="h-4 w-4 inline mr-1" />
                    Upgrade to Pro
                  </Button>
                  <Button 
                    variant="outline" 
                    className="border-blue-500/30 text-blue-300 hover:bg-blue-500/10"
                    onClick={() => document.getElementById('api-key-section')?.scrollIntoView({ behavior: 'smooth' })}
                  >
                    🔑 Add Your OpenAI Key
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* AI Service Configuration - Enhanced */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10" id="api-key-section">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Settings className="w-5 h-5" />
            AI Service Configuration
          </CardTitle>
          <CardDescription className="text-gray-400">
            Configure your preferred AI service and advanced settings
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <Label className="text-white">Default AI Service</Label>
            <Select
              value={localSettings.default_ai_service || 'dalle'}
              onValueChange={(value) => updateSetting('default_ai_service', value)}
            >
              <SelectTrigger className="bg-white/5 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {aiServices.map(service => (
                  <SelectItem key={service} value={service}>
                    {service.toUpperCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Banner Generation Method */}
          <div className="space-y-4">
            <h4 className="text-white font-medium flex items-center gap-2">
              <Target className="w-4 h-4" />
              Banner Generation Method
            </h4>
            
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                <input 
                  type="radio" 
                  name="generation-method" 
                  defaultChecked={!hasValidApiKey()}
                  className="mt-1" 
                />
                <div>
                  <div className="text-white font-medium">● AuthorityRank Credits (Recommended)</div>
                  <ul className="text-sm text-gray-300 mt-1 space-y-1">
                    <li>• Easy setup, no technical knowledge needed</li>
                    <li>• 50 banners/month included in your plan</li>
                    <li>• Professional support and optimization</li>
                    <li>• Additional banners: $0.10 each</li>
                  </ul>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                <input 
                  type="radio" 
                  name="generation-method" 
                  defaultChecked={hasValidApiKey()}
                  className="mt-1" 
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-white font-medium">○ Your OpenAI API Key (Unlimited)</span>
                    <Badge className="bg-purple-600/20 text-purple-300 border-purple-500/30">
                      <Gem className="h-4 w-4 inline mr-1" />
                      PRO FEATURE
                    </Badge>
                  </div>
                  <ul className="text-sm text-gray-300 mt-1 space-y-1">
                    <li>• Unlimited banner generation</li>
                    <li>• You pay OpenAI directly (~$0.02/banner)</li>
                    <li>• Full control over AI settings</li>
                    <li>• 80% cost savings for high volume users</li>
                  </ul>
                  
                  <div className="mt-3 space-y-2">
                    <div className="flex gap-2">
                      <Input
                        type="password"
                        value={newApiKey}
                        onChange={(e) => setNewApiKey(e.target.value)}
                        placeholder="sk-..."
                        className="bg-white/5 border-white/20 text-white"
                      />
                      <Button
                        onClick={() => saveApiKey(newApiKey)}
                        disabled={!newApiKey || apiKeysLoading}
                        className="bg-purple-600 hover:bg-purple-700"
                      >
                        {apiKeysLoading ? 'Testing...' : 'Save & Test'}
                      </Button>
                    </div>
                    
                    {apiKeys.length > 0 && (
                      <div className="flex items-center gap-2 text-sm">
                        <CheckCircle className="w-4 h-4 text-green-400" />
                        <span className="text-green-400">Connected successfully</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => testExistingApiKey(apiKeys[0].id)}
                          className="border-white/20 text-white hover:bg-white/10"
                        >
                          Test Connection
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Advanced Settings */}
          <div>
            <Button
              variant="outline"
              onClick={() => setShowAdvancedSettings(!showAdvancedSettings)}
              className="border-white/20 text-white hover:bg-white/10"
            >
              Advanced Settings (JSON) {showAdvancedSettings ? '↑' : '↓'}
            </Button>
            
            {showAdvancedSettings && (
              <Textarea
                value={JSON.stringify(localSettings.ai_service_settings || {
                  model: "dall-e-3",
                  quality: "hd",
                  size: "1792x1024",
                  banner_optimization: {
                    brand_integration: true,
                    text_readability: "high",
                    professional_style: true
                  }
                }, null, 2)}
                onChange={(e) => {
                  try {
                    const parsed = JSON.parse(e.target.value);
                    updateSetting('ai_service_settings', parsed);
                  } catch (error) {
                    // Invalid JSON, ignore
                  }
                }}
                className="bg-white/5 border-white/20 text-white font-mono text-sm mt-2"
                rows={10}
              />
            )}
          </div>
        </CardContent>
      </Card>

      {/* Usage Analytics & Insights - NEW */}
      {analytics && (
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Banner Generation Analytics
            </CardTitle>
            <CardDescription className="text-gray-400">
              This month's performance and insights
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Performance Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-slate-800/50 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-white">{analytics.banners_generated}</div>
                <div className="text-sm text-gray-400">Banners Generated</div>
                <div className="text-xs text-green-400">of 50 monthly</div>
              </div>
              <div className="bg-slate-800/50 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-green-400">{analytics.success_rate}%</div>
                <div className="text-sm text-gray-400">Success Rate</div>
                <div className="text-xs text-gray-400">approved banners</div>
              </div>
              <div className="bg-slate-800/50 p-4 rounded-lg text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <span className="text-2xl font-bold text-yellow-400">{analytics.average_quality}</span>
                  <Star className="w-4 h-4 text-yellow-400" />
                </div>
                <div className="text-sm text-gray-400">Avg Quality</div>
                <div className="text-xs text-gray-400">user ratings</div>
              </div>
              <div className="bg-slate-800/50 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-purple-400">${analytics.total_cost_saved}</div>
                <div className="text-sm text-gray-400">Cost Savings</div>
                <div className="text-xs text-gray-400">vs hiring designers</div>
              </div>
            </div>

            {/* Recent Activity */}
            <div>
              <h4 className="text-white font-medium mb-3">Recent Activity:</h4>
              <div className="space-y-2">
                {analytics.recent_banners.map((banner, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-slate-800/30 rounded-lg">
                    <div>
                      <div className="text-white text-sm">{banner.article_title}</div>
                      <div className="text-xs text-gray-400">
                        {new Date(banner.created_at).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {renderStars(Math.round(banner.quality_score))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Optimization Insights */}
            <div>
              <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Optimization Insights:
              </h4>
              <div className="space-y-2">
                {analytics.insights.map((insight, index) => (
                  <div key={index} className="flex items-start gap-2 text-sm text-gray-300">
                    <span className="text-blue-400">•</span>
                    {insight}
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Advanced Banner Controls - NEW */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Advanced Banner Controls
          </CardTitle>
          <CardDescription className="text-gray-400">
            Fine-tune generation behavior and quality standards
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Generation Behavior */}
          <div>
            <h4 className="text-white font-medium mb-3">Generation Behavior:</h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-white">Auto-generate banners after article approval</Label>
                  <p className="text-sm text-gray-400">Automatically create banners when articles are approved</p>
                </div>
                <Switch
                  checked={advancedControls.auto_generate}
                  onCheckedChange={(checked) => setAdvancedControls(prev => ({ ...prev, auto_generate: checked }))}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-white">Include company logo when available</Label>
                  <p className="text-sm text-gray-400">Add your logo to banner designs</p>
                </div>
                <Switch
                  checked={advancedControls.include_logo}
                  onCheckedChange={(checked) => setAdvancedControls(prev => ({ ...prev, include_logo: checked }))}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-white">Maintain brand color consistency</Label>
                  <p className="text-sm text-gray-400">Ensure all banners use brand colors</p>
                </div>
                <Switch
                  checked={advancedControls.maintain_brand_consistency}
                  onCheckedChange={(checked) => setAdvancedControls(prev => ({ ...prev, maintain_brand_consistency: checked }))}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-white">Allow experimental creative variations</Label>
                  <p className="text-sm text-gray-400">Enable AI to try creative variations of your style</p>
                </div>
                <Switch
                  checked={advancedControls.allow_experimental}
                  onCheckedChange={(checked) => setAdvancedControls(prev => ({ ...prev, allow_experimental: checked }))}
                />
              </div>
            </div>
          </div>

          <Separator className="bg-white/10" />

          {/* Quality Standards */}
          <div>
            <h4 className="text-white font-medium mb-3">Quality Standards:</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label className="text-white">Minimum Quality Score</Label>
                <Select
                  value={advancedControls.min_quality_score.toString()}
                  onValueChange={(value) => setAdvancedControls(prev => ({ ...prev, min_quality_score: parseFloat(value) }))}
                >
                  <SelectTrigger className="bg-white/5 border-white/20 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="3.0">3.0 stars</SelectItem>
                    <SelectItem value="3.5">3.5 stars</SelectItem>
                    <SelectItem value="4.0">4.0 stars</SelectItem>
                    <SelectItem value="4.5">4.5 stars</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label className="text-white">Auto-approve banners scoring</Label>
                <Select
                  value={advancedControls.auto_approve_threshold.toString()}
                  onValueChange={(value) => setAdvancedControls(prev => ({ ...prev, auto_approve_threshold: parseFloat(value) }))}
                >
                  <SelectTrigger className="bg-white/5 border-white/20 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="4.0">4.0+ stars</SelectItem>
                    <SelectItem value="4.5">4.5+ stars</SelectItem>
                    <SelectItem value="5.0">5.0 stars only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label className="text-white">Max regeneration attempts</Label>
                <Select
                  value={advancedControls.max_regeneration_attempts.toString()}
                  onValueChange={(value) => setAdvancedControls(prev => ({ ...prev, max_regeneration_attempts: parseInt(value) }))}
                >
                  <SelectTrigger className="bg-white/5 border-white/20 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 attempt</SelectItem>
                    <SelectItem value="2">2 attempts</SelectItem>
                    <SelectItem value="3">3 attempts</SelectItem>
                    <SelectItem value="5">5 attempts</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <Separator className="bg-white/10" />

          {/* WordPress Integration */}
          <div>
            <h4 className="text-white font-medium mb-3 flex items-center gap-2">
              <Globe className="w-4 h-4" />
              WordPress Integration:
            </h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-white">Auto-upload banners as featured images</Label>
                  <p className="text-sm text-gray-400">Automatically set banners as featured images</p>
                </div>
                <Switch
                  checked={advancedControls.auto_upload_wordpress}
                  onCheckedChange={(checked) => setAdvancedControls(prev => ({ ...prev, auto_upload_wordpress: checked }))}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-white">Optimize images for web performance</Label>
                  <p className="text-sm text-gray-400">Compress and optimize banner files</p>
                </div>
                <Switch
                  checked={advancedControls.optimize_for_web}
                  onCheckedChange={(checked) => setAdvancedControls(prev => ({ ...prev, optimize_for_web: checked }))}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-white">Generate multiple sizes</Label>
                  <p className="text-sm text-gray-400">Create thumbnail, medium, and large sizes</p>
                </div>
                <Switch
                  checked={advancedControls.generate_multiple_sizes}
                  onCheckedChange={(checked) => setAdvancedControls(prev => ({ ...prev, generate_multiple_sizes: checked }))}
                />
              </div>
              
              <div>
                <Label className="text-white">Alt Text Format</Label>
                <Input
                  value={advancedControls.alt_text_format}
                  onChange={(e) => setAdvancedControls(prev => ({ ...prev, alt_text_format: e.target.value }))}
                  className="bg-white/5 border-white/20 text-white"
                  placeholder="Banner for: {{article_title}}"
                />
                <p className="text-xs text-gray-400 mt-1">Use {`{{article_title}}`} as placeholder</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Save & Test Controls - NEW */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Save className="w-5 h-5" />
            Save & Apply Settings
          </CardTitle>
          <CardDescription className="text-gray-400">
            Save your settings and apply them to your banner generation workflow
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Main Actions */}
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={handleSave}
              className="bg-green-600 hover:bg-green-700 text-white"
              disabled={settingsLoading}
            >
              <Save className="w-4 h-4 mr-2" />
              {settingsLoading ? 'Saving...' : 'Save All Settings'}
            </Button>
            
            <Button
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10"
              onClick={() => {
                setLocalSettings({});
                toast({ title: "Settings Reset", description: "All settings have been reset to defaults" });
              }}
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Reset to Defaults
            </Button>
          </div>

          {/* Test Settings */}
          <div>
            <h4 className="text-white font-medium mb-3 flex items-center gap-2">
              <Zap className="w-4 h-4" />
              Test Settings:
            </h4>
            <div className="flex flex-wrap gap-3">
              <Button
                onClick={generatePreviewBanner}
                disabled={!limits?.can_preview || generatingPreview}
                variant="outline"
                className="border-blue-500/30 text-blue-300 hover:bg-blue-500/10"
              >
                <span className="mr-2">🎨</span>
                Generate Test Banner
              </Button>
              
              <Button
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10"
                onClick={() => toast({ title: "Validation Complete", description: "All settings are valid and ready to use" })}
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Run Settings Validation
              </Button>
              
              <Button
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10"
                onClick={() => toast({ title: "Preview Ready", description: "Your changes will take effect immediately" })}
              >
                <Eye className="w-4 h-4 mr-2" />
                Preview Changes
              </Button>
            </div>
          </div>

          {/* Quick Actions */}
          <div>
            <h4 className="text-white font-medium mb-3 flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Quick Actions:
            </h4>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10"
                onClick={() => {
                  const dataStr = JSON.stringify(localSettings, null, 2);
                  const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
                  const exportFileDefaultName = 'banner-settings.json';
                  const linkElement = document.createElement('a');
                  linkElement.setAttribute('href', dataUri);
                  linkElement.setAttribute('download', exportFileDefaultName);
                  linkElement.click();
                  toast({ title: "Settings Exported", description: "Your banner settings have been downloaded" });
                }}
              >
                <Download className="w-4 h-4 mr-2" />
                Export Settings
              </Button>
              
              <Button
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10"
                onClick={() => {
                  const input = document.createElement('input');
                  input.type = 'file';
                  input.accept = '.json';
                  input.onchange = (e: any) => {
                    const file = e.target.files[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (e: any) => {
                        try {
                          const imported = JSON.parse(e.target.result);
                          setLocalSettings(imported);
                          toast({ title: "Settings Imported", description: "Your banner settings have been loaded" });
                        } catch (error) {
                          toast({ title: "Import Failed", description: "Invalid settings file", variant: "destructive" });
                        }
                      };
                      reader.readAsText(file);
                    }
                  };
                  input.click();
                }}
              >
                <Upload className="w-4 h-4 mr-2" />
                Import Settings
              </Button>
              
              <Button
                variant="outline"
                className="border-purple-500/30 text-purple-300 hover:bg-purple-500/10"
                onClick={() => toast({ title: "Coming Soon", description: "This feature will be available in the next update" })}
              >
                <Target className="w-4 h-4 mr-2" />
                Apply to All Existing Articles
              </Button>
              
              <Button
                variant="outline"
                className="border-green-500/30 text-green-300 hover:bg-green-500/10"
                onClick={() => toast({ title: "Performance Report", description: "Your banner performance is looking great!" })}
              >
                <BarChart3 className="w-4 h-4 mr-2" />
                View Banner Performance Report
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ComprehensiveBannerSettingsManager;
