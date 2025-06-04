import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Target, Brain, Users, BookOpen, MessageCircle, BarChart3, Eye, Check, Zap, Palette } from 'lucide-react';
import StrategyPreviewModal from './strategy/StrategyPreviewModal';
import AudienceDemographics from './strategy/AudienceDemographics';
import VisualDesign from './strategy/VisualDesign';
import { Customer } from '@/types/customer';

interface ContentStrategyProps {
  customer: Customer;
  onUpdate: () => void;
}

interface StrategySettings {
  contentGoal: string;
  messageStyle: string[];
  audienceProfile?: {
    ageGroup: string;
    genderFocus: string;
    incomeLevel: string;
    education: string;
    professionalLevel: string;
    companySize: string;
    techSavviness: string;
    lifestyle: string;
  };
  contentDepth: string;
  communicationStyle: string;
  campaignStrategy: string;
  visualDesign?: {
    brand_color_1: string;
    brand_color_2: string;
    brand_color_3: string;
    brand_color_4: string;
    brand_color_usage: string;
    design_style: string;
    visual_mood: string;
    color_intensity: number;
    use_gradients: boolean;
    visual_elements: string[];
    background_style: string;
    business_industry: string;
    custom_industry: string;
    avoid_elements: string;
    avoid_colors: string;
    adapt_to_post_mood: boolean;
    include_trends: boolean;
    image_format: string;
    image_quality: string;
    visual_complexity: number;
    use_photography: boolean;
    use_layers: boolean;
    enforce_colors: boolean;
    enforce_consistency: boolean;
    creative_freedom: number;
    use_metaphors: boolean;
    include_content_icons: boolean;
  };
  // Keep legacy fields for backward compatibility
  targetMarket?: string;
  secondaryMarkets?: string[];
  marketAdaptations?: Record<string, any>;
}

const ContentStrategy: React.FC<ContentStrategyProps> = ({ customer, onUpdate }) => {
  const [settings, setSettings] = useState<StrategySettings>({
    contentGoal: 'brandBuilding',
    messageStyle: ['authoritative'],
    audienceProfile: {
      ageGroup: 'millennials',
      genderFocus: 'neutral',
      incomeLevel: 'middle',
      education: 'university',
      professionalLevel: 'mid-management',
      companySize: 'small',
      techSavviness: 'comfortable',
      lifestyle: 'balanced'
    },
    contentDepth: 'overview',
    communicationStyle: 'semiformal',
    campaignStrategy: 'standalone',
    visualDesign: {
      brand_color_1: '#0066CC',
      brand_color_2: '#FF6600',
      brand_color_3: '',
      brand_color_4: '',
      brand_color_usage: '',
      design_style: 'Professional',
      visual_mood: 'Professional',
      color_intensity: 6,
      use_gradients: false,
      visual_elements: [],
      background_style: 'Abstract',
      business_industry: 'Technology',
      custom_industry: '',
      avoid_elements: '',
      avoid_colors: '',
      adapt_to_post_mood: false,
      include_trends: false,
      image_format: 'Square (1024x1024)',
      image_quality: 'HD',
      visual_complexity: 6,
      use_photography: false,
      use_layers: false,
      enforce_colors: true,
      enforce_consistency: true,
      creative_freedom: 5,
      use_metaphors: false,
      include_content_icons: true
    }
  });
  
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [savedTabs, setSavedTabs] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadStrategySettings();
  }, [customer.id]);

  const loadStrategySettings = async () => {
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('strategy_settings')
        .eq('id', customer.id)
        .single();

      if (error) throw error;

      if (data?.strategy_settings) {
        const strategyData = data.strategy_settings as Record<string, any>;
        const loadedSettings: StrategySettings = {
          contentGoal: strategyData.contentGoal || 'brandBuilding',
          messageStyle: Array.isArray(strategyData.messageStyle) ? strategyData.messageStyle : ['authoritative'],
          audienceProfile: strategyData.audienceProfile || {
            ageGroup: 'millennials',
            genderFocus: 'neutral',
            incomeLevel: 'middle',
            education: 'university',
            professionalLevel: 'mid-management',
            companySize: 'small',
            techSavviness: 'comfortable',
            lifestyle: 'balanced'
          },
          contentDepth: strategyData.contentDepth || 'overview',
          communicationStyle: strategyData.communicationStyle || 'semiformal',
          campaignStrategy: strategyData.campaignStrategy || 'standalone',
          visualDesign: strategyData.visualDesign || {
            brand_color_1: '#0066CC',
            brand_color_2: '#FF6600',
            brand_color_3: '',
            brand_color_4: '',
            brand_color_usage: '',
            design_style: 'Professional',
            visual_mood: 'Professional',
            color_intensity: 6,
            use_gradients: false,
            visual_elements: [],
            background_style: 'Abstract',
            business_industry: 'Technology',
            custom_industry: '',
            avoid_elements: '',
            avoid_colors: '',
            adapt_to_post_mood: false,
            include_trends: false,
            image_format: 'Square (1024x1024)',
            image_quality: 'HD',
            visual_complexity: 6,
            use_photography: false,
            use_layers: false,
            enforce_colors: true,
            enforce_consistency: true,
            creative_freedom: 5,
            use_metaphors: false,
            include_content_icons: true
          },
          // Legacy fields for backward compatibility
          targetMarket: strategyData.targetMarket,
          secondaryMarkets: strategyData.secondaryMarkets,
          marketAdaptations: strategyData.marketAdaptations
        };
        setSettings(loadedSettings);
        setSavedTabs(new Set(['goals', 'psychology', 'demographics', 'structure', 'visual']));
      }
    } catch (error) {
      console.error('Error loading strategy settings:', error);
    }
  };

  const handleQuickSetup = (industryType: string) => {
    const quickSetups = {
      b2b: {
        contentGoal: 'leadGeneration',
        messageStyle: ['rational', 'authoritative'],
        contentDepth: 'stepByStep',
        communicationStyle: 'formal',
        audienceProfile: {
          ageGroup: 'gen-x',
          genderFocus: 'neutral',
          incomeLevel: 'premium',
          education: 'advanced',
          professionalLevel: 'executive',
          companySize: 'enterprise',
          techSavviness: 'comfortable',
          lifestyle: 'fast-paced'
        }
      },
      ecommerce: {
        contentGoal: 'leadGeneration',
        messageStyle: ['emotional', 'educational'],
        contentDepth: 'overview',
        communicationStyle: 'conversational',
        audienceProfile: {
          ageGroup: 'millennials',
          genderFocus: 'neutral',
          incomeLevel: 'middle',
          education: 'university',
          professionalLevel: 'mid-management',
          companySize: 'small',
          techSavviness: 'comfortable',
          lifestyle: 'balanced'
        }
      },
      tech: {
        contentGoal: 'brandBuilding',
        messageStyle: ['educational', 'authoritative'],
        contentDepth: 'deepAnalysis',
        communicationStyle: 'semiformal',
        audienceProfile: {
          ageGroup: 'millennials',
          genderFocus: 'neutral',
          incomeLevel: 'middle',
          education: 'advanced',
          professionalLevel: 'entrepreneur',
          companySize: 'small',
          techSavviness: 'expert',
          lifestyle: 'fast-paced'
        }
      },
      health: {
        contentGoal: 'education',
        messageStyle: ['educational', 'authoritative'],
        contentDepth: 'stepByStep',
        communicationStyle: 'formal',
        audienceProfile: {
          ageGroup: 'gen-x',
          genderFocus: 'neutral',
          incomeLevel: 'middle',
          education: 'advanced',
          professionalLevel: 'mid-management',
          companySize: 'medium',
          techSavviness: 'comfortable',
          lifestyle: 'thoughtful'
        }
      }
    };

    const setup = quickSetups[industryType as keyof typeof quickSetups];
    if (setup) {
      setSettings(prev => ({ ...prev, ...setup }));
      toast({
        title: "Quick Setup Applied",
        description: `${industryType.toUpperCase()} strategy template has been applied.`
      });
    }
  };

  const handleSettingChange = (key: keyof StrategySettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    
    const tabMapping: Record<string, string> = {
      contentGoal: 'goals',
      messageStyle: 'psychology',
      audienceProfile: 'demographics',
      contentDepth: 'structure',
      communicationStyle: 'structure',
      campaignStrategy: 'structure',
      visualDesign: 'visual'
    };
    
    const affectedTab = tabMapping[key];
    if (affectedTab) {
      setSavedTabs(prev => {
        const newSet = new Set(prev);
        newSet.delete(affectedTab);
        return newSet;
      });
    }
  };

  const handleMessageStyleToggle = (style: string) => {
    setSettings(prev => ({
      ...prev,
      messageStyle: prev.messageStyle.includes(style)
        ? prev.messageStyle.filter(s => s !== style)
        : [...prev.messageStyle, style]
    }));
    
    setSavedTabs(prev => {
      const newSet = new Set(prev);
      newSet.delete('psychology');
      return newSet;
    });
  };

  const handleVisualDesignChange = (visualDesign: any) => {
    setSettings(prev => ({ ...prev, visualDesign }));
    setSavedTabs(prev => {
      const newSet = new Set(prev);
      newSet.delete('visual');
      return newSet;
    });
  };

  const syncWithActivepieces = async () => {
    setIsSyncing(true);
    try {
      // Call edge function to sync strategy with Activepieces
      const { data, error } = await supabase.functions.invoke('sync-content-strategy', {
        body: {
          customerId: customer.id,
          strategySettings: settings,
          workflowId: customer.activepieces_workflow_id
        }
      });

      if (error) throw error;

      toast({
        title: "Strategy Synced",
        description: "Your content strategy has been updated in the automation system.",
        duration: 5000
      });
    } catch (error: any) {
      console.error('Error syncing with Activepieces:', error);
      toast({
        title: "Sync Failed",
        description: "Failed to sync strategy with automation system. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const saveStrategy = async () => {
    setIsLoading(true);
    try {
      const settingsForDb = {
        contentGoal: settings.contentGoal,
        messageStyle: settings.messageStyle,
        audienceProfile: settings.audienceProfile,
        contentDepth: settings.contentDepth,
        communicationStyle: settings.communicationStyle,
        campaignStrategy: settings.campaignStrategy,
        visualDesign: settings.visualDesign
      };

      const { error } = await supabase
        .from('customers')
        .update({
          strategy_settings: settingsForDb,
          updated_at: new Date().toISOString()
        })
        .eq('id', customer.id);

      if (error) throw error;

      toast({
        title: "Strategy Saved",
        description: "Your content strategy has been updated successfully."
      });

      setSavedTabs(new Set(['goals', 'psychology', 'demographics', 'structure', 'visual']));
      
      // Auto-sync with Activepieces if workflow ID exists
      if (customer.activepieces_workflow_id) {
        await syncWithActivepieces();
      }
      
      onUpdate();
    } catch (error: any) {
      console.error('Error saving strategy:', error);
      toast({
        title: "Save Failed",
        description: error.message || "Failed to save strategy settings.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const resetSettings = () => {
    setSettings({
      contentGoal: 'brandBuilding',
      messageStyle: ['authoritative'],
      audienceProfile: {
        ageGroup: 'millennials',
        genderFocus: 'neutral',
        incomeLevel: 'middle',
        education: 'university',
        professionalLevel: 'mid-management',
        companySize: 'small',
        techSavviness: 'comfortable',
        lifestyle: 'balanced'
      },
      contentDepth: 'overview',
      communicationStyle: 'semiformal',
      campaignStrategy: 'standalone',
      visualDesign: {
        brand_color_1: '#0066CC',
        brand_color_2: '#FF6600',
        brand_color_3: '',
        brand_color_4: '',
        brand_color_usage: '',
        design_style: 'Professional',
        visual_mood: 'Professional',
        color_intensity: 6,
        use_gradients: false,
        visual_elements: [],
        background_style: 'Abstract',
        business_industry: 'Technology',
        custom_industry: '',
        avoid_elements: '',
        avoid_colors: '',
        adapt_to_post_mood: false,
        include_trends: false,
        image_format: 'Square (1024x1024)',
        image_quality: 'HD',
        visual_complexity: 6,
        use_photography: false,
        use_layers: false,
        enforce_colors: true,
        enforce_consistency: true,
        creative_freedom: 5,
        use_metaphors: false,
        include_content_icons: true
      }
    });
    setSavedTabs(new Set());
  };

  return (
    <div className="space-y-6">
      {/* Automation Status Banner */}
      {customer.activepieces_workflow_id && (
        <Card className="bg-blue-500/10 backdrop-blur-md border-blue-500/20">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Zap className="w-5 h-5 text-blue-400" />
                <div>
                  <h3 className="text-white font-medium">Automation Connected</h3>
                  <p className="text-blue-300 text-sm">
                    Changes will automatically update your content generation workflow
                  </p>
                </div>
              </div>
              <Button
                onClick={syncWithActivepieces}
                disabled={isSyncing}
                size="sm"
                className="bg-blue-600 hover:bg-blue-700"
              >
                {isSyncing ? 'Syncing...' : 'Sync Now'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Setup */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <BarChart3 className="w-5 h-5 mr-2" />
            Quick Setup Templates
          </CardTitle>
          <CardDescription className="text-gray-300">
            Get started quickly with industry-optimized templates
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              onClick={() => handleQuickSetup('b2b')}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              🏢 B2B
            </Button>
            <Button
              variant="outline"
              onClick={() => handleQuickSetup('ecommerce')}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              🛍️ E-commerce
            </Button>
            <Button
              variant="outline"
              onClick={() => handleQuickSetup('tech')}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              💡 Tech
            </Button>
            <Button
              variant="outline"
              onClick={() => handleQuickSetup('health')}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              🏥 Health
            </Button>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="goals" className="space-y-6">
        <TabsList className="bg-white/10 border-white/20">
          <TabsTrigger value="goals" className="text-white flex items-center gap-2">
            Content Goals
            {savedTabs.has('goals') && <Check className="w-3 h-3 text-green-400" />}
          </TabsTrigger>
          <TabsTrigger value="psychology" className="text-white flex items-center gap-2">
            Message Psychology
            {savedTabs.has('psychology') && <Check className="w-3 h-3 text-green-400" />}
          </TabsTrigger>
          <TabsTrigger value="demographics" className="text-white flex items-center gap-2">
            <Users className="w-4 h-4" />
            Audience Demographics
            {savedTabs.has('demographics') && <Check className="w-3 h-3 text-green-400" />}
          </TabsTrigger>
          <TabsTrigger value="structure" className="text-white flex items-center gap-2">
            Content Structure
            {savedTabs.has('structure') && <Check className="w-3 h-3 text-green-400" />}
          </TabsTrigger>
          <TabsTrigger value="visual" className="text-white flex items-center gap-2">
            <Palette className="w-4 h-4" />
            Visual Design
            {savedTabs.has('visual') && <Check className="w-3 h-3 text-green-400" />}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="goals">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Target className="w-5 h-5 mr-2" />
                Primary Content Goal
              </CardTitle>
              <CardDescription className="text-gray-300">
                Choose your main content objective - this will adapt your AI content generation
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RadioGroup
                value={settings.contentGoal}
                onValueChange={(value) => handleSettingChange('contentGoal', value)}
                className="space-y-3"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="brandBuilding" id="brandBuilding" />
                  <Label htmlFor="brandBuilding" className="text-white">
                    Brand Building - Focus on storytelling & authority
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="leadGeneration" id="leadGeneration" />
                  <Label htmlFor="leadGeneration" className="text-white">
                    Lead Generation - Maximize conversions & CTAs
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="seoFocus" id="seoFocus" />
                  <Label htmlFor="seoFocus" className="text-white">
                    SEO Domination - Keyword-rich, search-optimized
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="communityBuilding" id="communityBuilding" />
                  <Label htmlFor="communityBuilding" className="text-white">
                    Community Building - Engagement & interaction focus
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="education" id="education" />
                  <Label htmlFor="education" className="text-white">
                    Product Education - Teaching & how-to content
                  </Label>
                </div>
              </RadioGroup>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="psychology">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Brain className="w-5 h-5 mr-2" />
                Message Psychology
              </CardTitle>
              <CardDescription className="text-gray-300">
                Select messaging styles (you can choose multiple)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { id: 'emotional', label: 'Emotional - "Transform your business dreams into reality"' },
                  { id: 'rational', label: 'Rational - "Studies show 300% ROI improvement"' },
                  { id: 'inspirational', label: 'Inspirational - "You can be the next success story"' },
                  { id: 'humorous', label: 'Humorous - Light, entertaining, memorable' },
                  { id: 'educational', label: 'Educational - Teaching, explaining, informing' },
                  { id: 'authoritative', label: 'Authoritative - "Industry experts recommend this approach"' }
                ].map((style) => (
                  <div key={style.id} className="flex items-start space-x-2">
                    <input
                      type="checkbox"
                      id={style.id}
                      checked={settings.messageStyle.includes(style.id)}
                      onChange={() => handleMessageStyleToggle(style.id)}
                      className="text-blue-500 mt-1"
                    />
                    <Label htmlFor={style.id} className="text-white text-sm leading-relaxed">
                      {style.label}
                    </Label>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="demographics">
          <AudienceDemographics
            settings={settings}
            onSettingsChange={setSettings}
          />
        </TabsContent>

        <TabsContent value="structure">
          <div className="space-y-6">
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <BookOpen className="w-5 h-5 mr-2" />
                  Content Depth & Structure
                </CardTitle>
                <CardDescription className="text-gray-300">
                  Choose your preferred content type and structure
                </CardDescription>
              </CardHeader>
              <CardContent>
                <RadioGroup
                  value={settings.contentDepth}
                  onValueChange={(value) => handleSettingChange('contentDepth', value)}
                  className="space-y-3"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="overview" id="overview" />
                    <Label htmlFor="overview" className="text-white">
                      Overview Articles - High-level insights & trends
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="stepByStep" id="stepByStep" />
                    <Label htmlFor="stepByStep" className="text-white">
                      Step-by-Step Guides - Actionable tutorials
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="deepAnalysis" id="deepAnalysis" />
                    <Label htmlFor="deepAnalysis" className="text-white">
                      Deep Analysis - Research-heavy, detailed content
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="caseStudies" id="caseStudies" />
                    <Label htmlFor="caseStudies" className="text-white">
                      Case Studies - Real examples & success stories
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="comparison" id="comparison" />
                    <Label htmlFor="comparison" className="text-white">
                      Comparison Posts - Product/service comparisons
                    </Label>
                  </div>
                </RadioGroup>
              </CardContent>
            </Card>

            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <MessageCircle className="w-5 h-5 mr-2" />
                  Communication Style
                </CardTitle>
                <CardDescription className="text-gray-300">
                  Set the formality level and tone
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <Label className="text-white">Language Formality</Label>
                    <Select
                      value={settings.communicationStyle}
                      onValueChange={(value) => handleSettingChange('communicationStyle', value)}
                    >
                      <SelectTrigger className="bg-white/10 border-white/20 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="formal">Formal Professional</SelectItem>
                        <SelectItem value="semiformal">Semi-Formal</SelectItem>
                        <SelectItem value="conversational">Conversational</SelectItem>
                        <SelectItem value="friendly">Friendly & Direct</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="text-white">Content Campaign Strategy</Label>
                    <Select
                      value={settings.campaignStrategy}
                      onValueChange={(value) => handleSettingChange('campaignStrategy', value)}
                    >
                      <SelectTrigger className="bg-white/10 border-white/20 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="standalone">Standalone Articles</SelectItem>
                        <SelectItem value="contentSeries">Content Series</SelectItem>
                        <SelectItem value="seasonal">Seasonal Campaigns</SelectItem>
                        <SelectItem value="productLaunch">Product Launch Support</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="visual">
          <VisualDesign
            settings={settings.visualDesign || {
              brand_color_1: '#0066CC',
              brand_color_2: '#FF6600',
              brand_color_3: '',
              brand_color_4: '',
              brand_color_usage: '',
              design_style: 'Professional',
              visual_mood: 'Professional',
              color_intensity: 6,
              use_gradients: false,
              visual_elements: [],
              background_style: 'Abstract',
              business_industry: 'Technology',
              custom_industry: '',
              avoid_elements: '',
              avoid_colors: '',
              adapt_to_post_mood: false,
              include_trends: false,
              image_format: 'Square (1024x1024)',
              image_quality: 'HD',
              visual_complexity: 6,
              use_photography: false,
              use_layers: false,
              enforce_colors: true,
              enforce_consistency: true,
              creative_freedom: 5,
              use_metaphors: false,
              include_content_icons: true
            }}
            onSettingsChange={handleVisualDesignChange}
          />
        </TabsContent>
      </Tabs>

      {/* Action Buttons */}
      <div className="flex justify-between">
        <div className="space-x-3">
          <Button
            onClick={() => setIsPreviewOpen(true)}
            variant="outline"
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
          >
            <Eye className="w-4 h-4 mr-2" />
            Preview Impact
          </Button>
        </div>
        <div className="space-x-3">
          <Button
            onClick={resetSettings}
            variant="outline"
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
          >
            Reset All
          </Button>
          <Button
            onClick={saveStrategy}
            disabled={isLoading}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isLoading ? 'Saving...' : customer.activepieces_workflow_id ? 'Save & Sync Strategy' : 'Save Strategy'}
          </Button>
        </div>
      </div>

      <StrategyPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        settings={settings}
        onApplyStrategy={saveStrategy}
      />
    </div>
  );
};

export default ContentStrategy;
