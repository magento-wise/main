import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Palette, 
  Save, 
  RefreshCw, 
  Eye, 
  Copy,
  Lightbulb,
  Settings,
  Brush,
  ImageIcon,
  Code,
  Download,
  Upload,
  Shield,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useBannerSettings } from '@/hooks/useBannerSettings';
import { useBannerPrompts } from '@/hooks/useBannerPrompts';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import SecurityGuard from '@/components/security/SecurityGuard';

const BannerPrompt = () => {
  const { user } = useAuth();
  const { bannerSettings, loading: settingsLoading } = useBannerSettings();
  const { 
    bannerPrompts, 
    currentPrompt, 
    setCurrentPrompt, 
    loading: promptsLoading, 
    saveBannerPrompt 
  } = useBannerPrompts();
  
  const [customPrompt, setCustomPrompt] = useState('');
  const [previewPrompt, setPreviewPrompt] = useState('');
  const [saving, setSaving] = useState(false);

  // Sample article data for testing
  const [sampleArticle, setSampleArticle] = useState({
    title: 'How to Optimize Your Website for Better SEO Rankings',
    category: 'Digital Marketing',
    content: 'Search engine optimization is crucial for online visibility. Learn the latest techniques to improve your website rankings...',
    topic: 'SEO'
  });

  const loading = settingsLoading || promptsLoading;

  useEffect(() => {
    // Load custom instructions from current prompt
    if (currentPrompt?.custom_instructions) {
      setCustomPrompt(currentPrompt.custom_instructions);
    }
  }, [currentPrompt]);

  // Generate preview prompt
  const generatePreviewPrompt = () => {
    if (!bannerSettings) return;
    
    let prompt = `Create a professional banner image specifically for an article titled "${sampleArticle.title}"`;
    
    // Add content context
    prompt += ` covering topics related to: ${sampleArticle.content.substring(0, 100)}...`;
    
    // Add category
    if (sampleArticle.category) {
      prompt += ` in the ${sampleArticle.category} category`;
    }
    
    // Add topic
    if (sampleArticle.topic) {
      prompt += ` focusing on ${sampleArticle.topic}`;
    }
    
    // Add design settings
    if (bannerSettings.design_style) {
      prompt += `. Use a ${bannerSettings.design_style} design style`;
    }
    
    if (bannerSettings.visual_mood) {
      prompt += ` with a ${bannerSettings.visual_mood} mood`;
    }
    
    // Add colors
    const colors = [];
    if (bannerSettings.primary_brand_color) colors.push(bannerSettings.primary_brand_color);
    if (bannerSettings.secondary_brand_color) colors.push(bannerSettings.secondary_brand_color);
    if (colors.length > 0) {
      prompt += `. Use these brand colors: ${colors.join(', ')}`;
    }
    
    // Add custom prompt if exists
    if (customPrompt) {
      prompt += `. Additional requirements: ${customPrompt}`;
    }
    
    prompt += `. Create a horizontal banner that visually represents the specific content and themes of this article. No text overlays needed.`;
    
    setPreviewPrompt(prompt);
  };

  const saveCustomPrompt = async () => {
    setSaving(true);
    try {
      if (currentPrompt) {
        // Update existing prompt with custom instructions
        const success = await saveBannerPrompt({
          prompt_name: currentPrompt.prompt_name,
          base_prompt_template: currentPrompt.base_prompt_template,
          custom_instructions: customPrompt,
          technical_specifications: currentPrompt.technical_specifications,
          style_preferences: currentPrompt.style_preferences
        });
        
        if (success) {
          toast.success('Custom prompt saved successfully!');
        }
      } else {
        toast.error('No current prompt selected');
      }
    } catch (error) {
      console.error('Error saving custom prompt:', error);
      toast.error('Failed to save custom prompt');
    } finally {
      setSaving(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard!');
  };

  // Generate full prompt template with variables
  const getFullPromptTemplate = () => {
    return `Create a professional banner image specifically for an article titled "{article_title}" with the following key message: "{article_excerpt}" covering topics related to: {article_content} in the {article_category} category focusing on {article_topic}.

Use a {design_style} design style with a {visual_mood} mood. Create {banner_style} visual elements. Use these brand colors: {brand_colors}. Color intensity should be {color_intensity}.

Keep the composition {complexity_level} in complexity. Include these visual elements: {preferred_elements}. Avoid these elements: {avoid_elements}. Draw inspiration from: {inspiration_keywords} as they relate to the article topic. This is for the {business_industry} industry.

{custom_prompt}

{technical_specs}

Create a horizontal banner that visually represents the specific content and themes of this article about "{article_title}". The image should be immediately recognizable as relating to this particular article's subject matter. No text overlays needed.`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <div className="flex items-center">
          <RefreshCw className="w-6 h-6 animate-spin text-blue-400 mr-2" />
          <span className="text-gray-300">Loading banner prompt settings...</span>
        </div>
      </div>
    );
  }

  return (
    <SecurityGuard requireOwner={true} redirectTo="/dashboard">
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-purple-600/20 rounded-lg">
                <Palette className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white">Banner Prompt Center</h1>
                <p className="text-gray-300 mt-1">
                  Customize and preview AI banner generation prompts (Admin Only)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-red-400 border-red-400">
                <Shield className="w-3 h-3 mr-1" />
                Admin Only
              </Badge>
              <Badge variant="outline" className="text-purple-400 border-purple-400">
                AI Prompt Engineering
              </Badge>
            </div>
          </div>

          <Tabs defaultValue="custom" className="space-y-6">
            <TabsList className="bg-white/10 border-white/20">
              <TabsTrigger value="custom" className="text-white">
                <Brush className="w-4 h-4 mr-2" />
                Custom Prompt
              </TabsTrigger>
              <TabsTrigger value="preview" className="text-white">
                <Eye className="w-4 h-4 mr-2" />
                Live Preview
              </TabsTrigger>
              <TabsTrigger value="template" className="text-white">
                <Code className="w-4 h-4 mr-2" />
                Template Structure
              </TabsTrigger>
            </TabsList>

            {/* Custom Prompt Tab */}
            <TabsContent value="custom" className="space-y-6">
              <Card className="bg-white/10 backdrop-blur-md border-white/20">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Code className="w-5 h-5" />
                    System-wide Banner Prompt
                  </CardTitle>
                  <CardDescription className="text-gray-300">
                    Configure the master banner generation prompt used for all users' articles
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="custom-prompt" className="text-white">
                      Global Prompt Instructions
                    </Label>
                    <Textarea
                      id="custom-prompt"
                      placeholder="e.g., Always include subtle gradient backgrounds, avoid dark colors, emphasize technology elements..."
                      value={customPrompt}
                      onChange={(e) => setCustomPrompt(e.target.value)}
                      className="bg-white/5 border-white/20 text-white placeholder:text-gray-400 min-h-32"
                      rows={4}
                    />
                    <p className="text-xs text-gray-400">
                      This text will be added to every banner generation prompt across the entire system
                    </p>
                  </div>

                  <div className="flex gap-3">
                    <Button 
                      onClick={saveCustomPrompt}
                      disabled={saving}
                      className="bg-purple-600 hover:bg-purple-700 text-white"
                    >
                      {saving ? (
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4 mr-2" />
                      )}
                      Save System Prompt
                    </Button>
                    
                    <Button 
                      variant="outline"
                      onClick={() => setCustomPrompt('')}
                      className="border-white/20 text-white hover:bg-white/10"
                    >
                      Clear
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Preview Tab */}
            <TabsContent value="preview" className="space-y-6">
              <Card className="bg-white/10 backdrop-blur-md border-white/20">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Eye className="w-5 h-5" />
                    Live Prompt Preview
                  </CardTitle>
                  <CardDescription className="text-gray-300">
                    See how the system prompt will be combined with article data and user settings
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Button 
                    onClick={generatePreviewPrompt}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Generate Preview
                  </Button>

                  {previewPrompt && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-white">Generated Prompt:</Label>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => copyToClipboard(previewPrompt)}
                          className="border-white/20 text-white hover:bg-white/10"
                        >
                          <Copy className="w-3 h-3 mr-1" />
                          Copy
                        </Button>
                      </div>
                      <div className="bg-black/30 rounded-lg p-4 border border-white/10">
                        <pre className="text-sm text-gray-300 whitespace-pre-wrap font-mono">
                          {previewPrompt}
                        </pre>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Template Structure Tab */}
            <TabsContent value="template" className="space-y-6">
              <Card className="bg-white/10 backdrop-blur-md border-white/20">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Code className="w-5 h-5" />
                    Full Banner Prompt Template
                  </CardTitle>
                  <CardDescription className="text-gray-300">
                    Complete prompt structure with all variable placeholders used in banner generation
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="text-white">Complete Prompt Template:</Label>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => copyToClipboard(getFullPromptTemplate())}
                        className="border-white/20 text-white hover:bg-white/10"
                      >
                        <Copy className="w-3 h-3 mr-1" />
                        Copy Template
                      </Button>
                    </div>
                    <div className="bg-black/30 rounded-lg p-4 border border-white/10">
                      <pre className="text-sm text-gray-300 whitespace-pre-wrap font-mono leading-relaxed">
                        {getFullPromptTemplate()}
                      </pre>
                    </div>
                  </div>

                  {/* Variable Explanations */}
                  <div className="space-y-3 mt-6">
                    <h4 className="text-white font-medium">Variable Explanations:</h4>
                    <div className="bg-white/5 rounded-lg p-4 space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div className="space-y-2">
                          <h5 className="text-blue-400 font-medium">Article Variables:</h5>
                          <div className="space-y-1 text-gray-300">
                            <div><code className="text-green-400">{'{article_title}'}</code> - The article title</div>
                            <div><code className="text-green-400">{'{article_content}'}</code> - First 300 chars of content</div>
                            <div><code className="text-green-400">{'{article_category}'}</code> - Article category</div>
                            <div><code className="text-green-400">{'{article_topic}'}</code> - Main topic/focus</div>
                            <div><code className="text-green-400">{'{article_excerpt}'}</code> - Article excerpt (if available)</div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <h5 className="text-purple-400 font-medium">User Settings Variables:</h5>
                          <div className="space-y-1 text-gray-300">
                            <div><code className="text-orange-400">{'{design_style}'}</code> - User's design preference</div>
                            <div><code className="text-orange-400">{'{visual_mood}'}</code> - User's mood preference</div>
                            <div><code className="text-orange-400">{'{banner_style}'}</code> - Banner style setting</div>
                            <div><code className="text-orange-400">{'{brand_colors}'}</code> - Primary/secondary colors</div>
                            <div><code className="text-orange-400">{'{color_intensity}'}</code> - Color intensity level</div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <h5 className="text-yellow-400 font-medium">Advanced Settings:</h5>
                          <div className="space-y-1 text-gray-300">
                            <div><code className="text-cyan-400">{'{complexity_level}'}</code> - Visual complexity</div>
                            <div><code className="text-cyan-400">{'{preferred_elements}'}</code> - Elements to include</div>
                            <div><code className="text-cyan-400">{'{avoid_elements}'}</code> - Elements to avoid</div>
                            <div><code className="text-cyan-400">{'{business_industry}'}</code> - Industry context</div>
                            <div><code className="text-cyan-400">{'{inspiration_keywords}'}</code> - Inspiration words</div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <h5 className="text-pink-400 font-medium">System & Final:</h5>
                          <div className="space-y-1 text-gray-300">
                            <div><code className="text-red-400">{'{custom_prompt}'}</code> - System-wide custom additions (this page)</div>
                            <div><code className="text-red-400">{'{technical_specs}'}</code> - Final technical requirements</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Tips and Best Practices */}
          <Card className="bg-gradient-to-r from-purple-900/40 to-blue-900/40 backdrop-blur-md border-purple-400/50">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-yellow-400" />
                Banner Prompt Best Practices (Admin Guide)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-white">
                <div className="space-y-2">
                  <h4 className="font-medium text-green-400">
                    <CheckCircle className="h-4 w-4 inline mr-1" />
                    Do Include:
                  </h4>
                  <ul className="space-y-1 text-gray-300">
                    <li>• Clear style guidelines for consistency</li>
                    <li>• Brand-neutral color instructions</li>
                    <li>• Professional quality requirements</li>
                    <li>• Technical specifications (no text overlays)</li>
                    <li>• Industry-agnostic visual elements</li>
                  </ul>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium text-red-400">
                    <XCircle className="h-4 w-4 inline mr-1" />
                    Avoid:
                  </h4>
                  <ul className="space-y-1 text-gray-300">
                    <li>• Overly specific brand requirements</li>
                    <li>• Hard-coded colors (use variables instead)</li>
                    <li>• Industry-specific terminology</li>
                    <li>• Conflicting style instructions</li>
                    <li>• Extremely long prompts (DALL-E has limits)</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </SecurityGuard>
  );
};

export default BannerPrompt;
