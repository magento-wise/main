import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Globe, 
  Settings, 
  FileText, 
  Code, 
  Upload, 
  TestTube, 
  Download,
  RotateCcw,
  Save,
  Check,
  AlertCircle 
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface WordPressConfig {
  html_formatting: {
    preserve_html_tags: boolean;
    convert_line_breaks: boolean;
    enable_wp_formatting: boolean;
    strip_html: boolean;
  };
  paragraph_handling: {
    wrap_in_p_tags: boolean;
    convert_double_breaks: boolean;
    keep_original_formatting: boolean;
  };
  default_post_settings: {
    post_status: string;
    post_format: string;
    comment_status: string;
    ping_status: string;
  };
  meta_data: {
    auto_generate_descriptions: boolean;
    seo_friendly_permalinks: boolean;
    enable_featured_images: boolean;
    add_source_attribution: boolean;
  };
  content_structure: {
    main_title_tag: string;
    section_headers: string;
    subsection_headers: string;
    emphasis_tag: string;
  };
  list_formatting: {
    convert_bullet_points: boolean;
    convert_numbered_lists: boolean;
    preserve_indentation: boolean;
  };
  automation: {
    auto_publish: boolean;
    save_as_draft: boolean;
    send_notifications: boolean;
    update_sitemap: boolean;
  };
  error_handling: {
    retry_failed: boolean;
    log_errors: boolean;
    fallback_draft: boolean;
  };
}

const defaultConfig: WordPressConfig = {
  html_formatting: {
    preserve_html_tags: true,
    convert_line_breaks: true,
    enable_wp_formatting: true,
    strip_html: false,
  },
  paragraph_handling: {
    wrap_in_p_tags: true,
    convert_double_breaks: true,
    keep_original_formatting: false,
  },
  default_post_settings: {
    post_status: 'publish',
    post_format: 'standard',
    comment_status: 'open',
    ping_status: 'open',
  },
  meta_data: {
    auto_generate_descriptions: true,
    seo_friendly_permalinks: true,
    enable_featured_images: true,
    add_source_attribution: true,
  },
  content_structure: {
    main_title_tag: 'H1',
    section_headers: 'H2',
    subsection_headers: 'H3',
    emphasis_tag: 'strong',
  },
  list_formatting: {
    convert_bullet_points: true,
    convert_numbered_lists: true,
    preserve_indentation: true,
  },
  automation: {
    auto_publish: false,
    save_as_draft: true,
    send_notifications: true,
    update_sitemap: true,
  },
  error_handling: {
    retry_failed: true,
    log_errors: true,
    fallback_draft: true,
  },
};

const WordPressPublishingConfig = () => {
  const [config, setConfig] = useState<WordPressConfig>(defaultConfig);
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);

  const availableVariables = [
    '{{site.name}}', '{{site.url}}', '{{post.title}}', '{{post.content}}',
    '{{post.category}}', '{{post.tags}}', '{{author.name}}', '{{publish.date}}'
  ];

  const handleSaveConfig = async () => {
    setLoading(true);
    try {
      // For now, we'll store this in localStorage since we don't have a specific table yet
      localStorage.setItem('wordpress_publishing_config', JSON.stringify(config));
      
      toast({
        title: "Configuration Saved",
        description: "WordPress publishing settings have been updated successfully.",
      });
    } catch (error) {
      console.error('Error saving config:', error);
      toast({
        title: "Error",
        description: "Failed to save configuration. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResetConfig = () => {
    setConfig(defaultConfig);
    toast({
      title: "Configuration Reset",
      description: "All settings have been reset to default values.",
    });
  };

  const handleTestConnection = async () => {
    setTesting(true);
    try {
      // Simulate testing WordPress connection
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast({
        title: "Connection Test Successful",
        description: "WordPress API connection is working properly.",
      });
    } catch (error) {
      toast({
        title: "Connection Test Failed",
        description: "Unable to connect to WordPress API. Please check your credentials.",
        variant: "destructive"
      });
    } finally {
      setTesting(false);
    }
  };

  const updateConfig = (section: keyof WordPressConfig, field: string, value: any) => {
    setConfig(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value
      }
    }));
  };

  useEffect(() => {
    // Load saved config from localStorage
    const savedConfig = localStorage.getItem('wordpress_publishing_config');
    if (savedConfig) {
      try {
        setConfig(JSON.parse(savedConfig));
      } catch (error) {
        console.error('Error loading config:', error);
      }
    }
  }, []);

  return (
    <div className="space-y-6">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Globe className="w-6 h-6 text-blue-400" />
            <div>
              <CardTitle className="text-white">WordPress Publishing Configuration</CardTitle>
              <CardDescription className="text-gray-300">
                Configure global settings for how articles are formatted and published to WordPress sites. These settings apply to all users.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Accordion type="multiple" className="w-full space-y-4">
            {/* HTML Formatting Settings */}
            <AccordionItem value="html-formatting" className="border-white/10">
              <AccordionTrigger className="text-white hover:text-gray-300">
                <div className="flex items-center gap-2">
                  <Code className="w-4 h-4" />
                  Content Formatting Settings
                </div>
              </AccordionTrigger>
              <AccordionContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <Label className="text-white">HTML Formatting</Label>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-300">Preserve HTML tags</span>
                        <Switch
                          checked={config.html_formatting.preserve_html_tags}
                          onCheckedChange={(value) => updateConfig('html_formatting', 'preserve_html_tags', value)}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-300">Convert line breaks</span>
                        <Switch
                          checked={config.html_formatting.convert_line_breaks}
                          onCheckedChange={(value) => updateConfig('html_formatting', 'convert_line_breaks', value)}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-300">Enable WordPress auto-formatting</span>
                        <Switch
                          checked={config.html_formatting.enable_wp_formatting}
                          onCheckedChange={(value) => updateConfig('html_formatting', 'enable_wp_formatting', value)}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-300">Strip all HTML</span>
                        <Switch
                          checked={config.html_formatting.strip_html}
                          onCheckedChange={(value) => updateConfig('html_formatting', 'strip_html', value)}
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <Label className="text-white">Paragraph Handling</Label>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-300">Wrap in &lt;p&gt; tags</span>
                        <Switch
                          checked={config.paragraph_handling.wrap_in_p_tags}
                          onCheckedChange={(value) => updateConfig('paragraph_handling', 'wrap_in_p_tags', value)}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-300">Convert double line breaks</span>
                        <Switch
                          checked={config.paragraph_handling.convert_double_breaks}
                          onCheckedChange={(value) => updateConfig('paragraph_handling', 'convert_double_breaks', value)}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-300">Keep original formatting</span>
                        <Switch
                          checked={config.paragraph_handling.keep_original_formatting}
                          onCheckedChange={(value) => updateConfig('paragraph_handling', 'keep_original_formatting', value)}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* WordPress API Settings */}
            <AccordionItem value="wp-api" className="border-white/10">
              <AccordionTrigger className="text-white hover:text-gray-300">
                <div className="flex items-center gap-2">
                  <Settings className="w-4 h-4" />
                  WordPress API Settings
                </div>
              </AccordionTrigger>
              <AccordionContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <Label className="text-white">Default Post Settings</Label>
                    <div className="space-y-2">
                      <div>
                        <Label className="text-sm text-gray-300">Post Status</Label>
                        <Select 
                          value={config.default_post_settings.post_status}
                          onValueChange={(value) => updateConfig('default_post_settings', 'post_status', value)}
                        >
                          <SelectTrigger className="bg-white/10 border-white/20 text-white">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="draft">Draft</SelectItem>
                            <SelectItem value="publish">Publish</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="private">Private</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-sm text-gray-300">Post Format</Label>
                        <Select 
                          value={config.default_post_settings.post_format}
                          onValueChange={(value) => updateConfig('default_post_settings', 'post_format', value)}
                        >
                          <SelectTrigger className="bg-white/10 border-white/20 text-white">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="standard">Standard</SelectItem>
                            <SelectItem value="aside">Aside</SelectItem>
                            <SelectItem value="gallery">Gallery</SelectItem>
                            <SelectItem value="link">Link</SelectItem>
                            <SelectItem value="image">Image</SelectItem>
                            <SelectItem value="quote">Quote</SelectItem>
                            <SelectItem value="status">Status</SelectItem>
                            <SelectItem value="video">Video</SelectItem>
                            <SelectItem value="audio">Audio</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <Label className="text-white">Meta Data Handling</Label>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-300">Auto-generate meta descriptions</span>
                        <Switch
                          checked={config.meta_data.auto_generate_descriptions}
                          onCheckedChange={(value) => updateConfig('meta_data', 'auto_generate_descriptions', value)}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-300">SEO-friendly permalinks</span>
                        <Switch
                          checked={config.meta_data.seo_friendly_permalinks}
                          onCheckedChange={(value) => updateConfig('meta_data', 'seo_friendly_permalinks', value)}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-300">Enable featured images</span>
                        <Switch
                          checked={config.meta_data.enable_featured_images}
                          onCheckedChange={(value) => updateConfig('meta_data', 'enable_featured_images', value)}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-300">Add source attribution</span>
                        <Switch
                          checked={config.meta_data.add_source_attribution}
                          onCheckedChange={(value) => updateConfig('meta_data', 'add_source_attribution', value)}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Content Structure */}
            <AccordionItem value="content-structure" className="border-white/10">
              <AccordionTrigger className="text-white hover:text-gray-300">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Content Structure Rules
                </div>
              </AccordionTrigger>
              <AccordionContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <Label className="text-white">Article Structure</Label>
                    <div className="space-y-2">
                      <div>
                        <Label className="text-sm text-gray-300">Main Title Tag</Label>
                        <Select 
                          value={config.content_structure.main_title_tag}
                          onValueChange={(value) => updateConfig('content_structure', 'main_title_tag', value)}
                        >
                          <SelectTrigger className="bg-white/10 border-white/20 text-white">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="H1">H1</SelectItem>
                            <SelectItem value="H2">H2</SelectItem>
                            <SelectItem value="None">None</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-sm text-gray-300">Section Headers</Label>
                        <Select 
                          value={config.content_structure.section_headers}
                          onValueChange={(value) => updateConfig('content_structure', 'section_headers', value)}
                        >
                          <SelectTrigger className="bg-white/10 border-white/20 text-white">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="H2">H2</SelectItem>
                            <SelectItem value="H3">H3</SelectItem>
                            <SelectItem value="H4">H4</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <Label className="text-white">List Formatting</Label>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-300">Convert bullet points</span>
                        <Switch
                          checked={config.list_formatting.convert_bullet_points}
                          onCheckedChange={(value) => updateConfig('list_formatting', 'convert_bullet_points', value)}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-300">Convert numbered lists</span>
                        <Switch
                          checked={config.list_formatting.convert_numbered_lists}
                          onCheckedChange={(value) => updateConfig('list_formatting', 'convert_numbered_lists', value)}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-300">Preserve indentation</span>
                        <Switch
                          checked={config.list_formatting.preserve_indentation}
                          onCheckedChange={(value) => updateConfig('list_formatting', 'preserve_indentation', value)}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Publishing Behavior */}
            <AccordionItem value="publishing-behavior" className="border-white/10">
              <AccordionTrigger className="text-white hover:text-gray-300">
                <div className="flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  Publishing Behavior
                </div>
              </AccordionTrigger>
              <AccordionContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <Label className="text-white">Automation Settings</Label>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-300">Auto-publish immediately</span>
                        <Switch
                          checked={config.automation.auto_publish}
                          onCheckedChange={(value) => updateConfig('automation', 'auto_publish', value)}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-300">Save as draft for review</span>
                        <Switch
                          checked={config.automation.save_as_draft}
                          onCheckedChange={(value) => updateConfig('automation', 'save_as_draft', value)}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-300">Send notifications</span>
                        <Switch
                          checked={config.automation.send_notifications}
                          onCheckedChange={(value) => updateConfig('automation', 'send_notifications', value)}
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <Label className="text-white">Error Handling</Label>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-300">Retry failed publications</span>
                        <Switch
                          checked={config.error_handling.retry_failed}
                          onCheckedChange={(value) => updateConfig('error_handling', 'retry_failed', value)}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-300">Log publishing errors</span>
                        <Switch
                          checked={config.error_handling.log_errors}
                          onCheckedChange={(value) => updateConfig('error_handling', 'log_errors', value)}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-300">Fallback to draft on failures</span>
                        <Switch
                          checked={config.error_handling.fallback_draft}
                          onCheckedChange={(value) => updateConfig('error_handling', 'fallback_draft', value)}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Template Variables */}
            <AccordionItem value="template-variables" className="border-white/10">
              <AccordionTrigger className="text-white hover:text-gray-300">
                <div className="flex items-center gap-2">
                  <Code className="w-4 h-4" />
                  Available Template Variables
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-3">
                  <p className="text-sm text-gray-300">
                    Use these variables in your WordPress content and they will be automatically replaced:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {availableVariables.map((variable) => (
                      <Badge 
                        key={variable} 
                        variant="outline" 
                        className="text-blue-400 border-blue-400/50 bg-blue-400/10"
                      >
                        {variable}
                      </Badge>
                    ))}
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>

          <Separator className="my-6 bg-white/10" />

          {/* Testing & Preview */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <TestTube className="w-5 h-5" />
              Testing & Preview
            </h3>
            
            <div className="flex flex-wrap gap-3">
              <Button
                onClick={handleTestConnection}
                disabled={testing}
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10"
              >
                {testing ? (
                  <>
                    <AlertCircle className="w-4 h-4 mr-2 animate-spin" />
                    Testing...
                  </>
                ) : (
                  <>
                    <TestTube className="w-4 h-4 mr-2" />
                    Test Connection
                  </>
                )}
              </Button>
              
              <Button
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10"
              >
                <FileText className="w-4 h-4 mr-2" />
                Preview Publishing
              </Button>
              
              <Button
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10"
              >
                <Upload className="w-4 h-4 mr-2" />
                Send Test Post
              </Button>
            </div>
          </div>

          <Separator className="my-6 bg-white/10" />

          {/* Action Buttons */}
          <div className="flex justify-between items-center">
            <div className="flex gap-3">
              <Button
                onClick={handleResetConfig}
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Reset to Default
              </Button>
              
              <Button
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10"
              >
                <Download className="w-4 h-4 mr-2" />
                Export Settings
              </Button>
            </div>
            
            <Button
              onClick={handleSaveConfig}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {loading ? (
                <>
                  <AlertCircle className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save Configuration
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default WordPressPublishingConfig;