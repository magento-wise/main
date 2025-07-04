
import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Copy, Globe, Settings, Target, Palette, Image, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { generateUserPrompt } from './utils/promptGenerator';
import { generateVisualPrompt, generateArticleBannerPrompt } from './utils/visualPromptGenerator';

interface UserPromptModalProps {
  user: any;
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'article' | 'visual';
}

const UserPromptModal: React.FC<UserPromptModalProps> = ({ 
  user, 
  isOpen, 
  onClose, 
  initialTab = 'article' 
}) => {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState(initialTab);
  const [articlePrompt, setArticlePrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  
  const visualPrompt = generateVisualPrompt(user);

  // Generate sample article-specific banner prompts
  const sampleArticlePrompts = [
    generateArticleBannerPrompt(user, "The Future of AI in Business"),
    generateArticleBannerPrompt(user, "Building Effective Teams in Remote Work"),
    generateArticleBannerPrompt(user, "Understanding Data Analytics for Beginners")
  ];

  // Load article prompt when component mounts or user changes
  useEffect(() => {
    const loadArticlePrompt = async () => {
      setIsLoading(true);
      try {
        const prompt = await generateUserPrompt(user);
        setArticlePrompt(prompt);
      } catch (error) {
        console.error('Error generating article prompt:', error);
        setArticlePrompt('Error loading prompt. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };

    if (isOpen) {
      loadArticlePrompt();
    }
  }, [user, isOpen]);

  const copyToClipboard = (content: string, type: string) => {
    navigator.clipboard.writeText(content);
    toast({
      title: "Copied to clipboard",
      description: `The ${type} prompt has been copied to your clipboard`,
    });
  };

  const handleTabChange = (value: string) => {
    if (value === 'article' || value === 'visual') {
      setActiveTab(value);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[85vh] bg-slate-900 border-white/10">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Target className="h-5 w-5 text-purple-400" />
            AI Prompts for {user.full_name || user.email}
          </DialogTitle>
          <DialogDescription className="text-gray-300">
            Personalized prompts for article writing and Model-E banner generation
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* User Info */}
          <div className="flex flex-wrap gap-2">
            <Badge className="bg-blue-500/20 text-blue-400">
              <Globe className="h-3 w-3 mr-1" />
              {user.wordpress_url || 'No website'}
            </Badge>
            {user.company && (
              <Badge className="bg-green-500/20 text-green-400">
                {user.company}
              </Badge>
            )}
            {user.strategy_settings && (
              <Badge className="bg-purple-500/20 text-purple-400">
                <Settings className="h-3 w-3 mr-1" />
                Strategy Configured
              </Badge>
            )}
            {user.strategy_settings?.visualDesign && (
              <Badge className="bg-orange-500/20 text-orange-400">
                <Palette className="h-3 w-3 mr-1" />
                Visual Design Set
              </Badge>
            )}
          </div>

          {/* Tabs for Article and Visual Prompts */}
          <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
            <TabsList className="grid w-full grid-cols-2 bg-white/10">
              <TabsTrigger value="article" className="data-[state=active]:bg-white/20 text-white">
                <Target className="h-4 w-4 mr-2" />
                Article Writing
              </TabsTrigger>
              <TabsTrigger value="visual" className="data-[state=active]:bg-white/20 text-white">
                <Image className="h-4 w-4 mr-2" />
                Model-E Banner Design
              </TabsTrigger>
            </TabsList>

            <TabsContent value="article" className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-white">Article Writing Prompt</h3>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => copyToClipboard(articlePrompt, 'article')}
                  className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Copy Prompt
                </Button>
              </div>
              
              {isLoading ? (
                <div className="min-h-[400px] bg-white/5 border border-white/20 rounded-md flex items-center justify-center">
                  <div className="flex items-center gap-2 text-white">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading prompt...
                  </div>
                </div>
              ) : (
                <Textarea
                  value={articlePrompt}
                  readOnly
                  className="min-h-[400px] bg-white/5 border-white/20 text-white font-mono text-sm"
                />
              )}
            </TabsContent>

            <TabsContent value="visual" className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-white">Model-E Banner Design Prompts</h3>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => copyToClipboard(visualPrompt, 'visual design')}
                  className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Copy All Prompts
                </Button>
              </div>
              
              <Textarea
                value={visualPrompt}
                readOnly
                className="min-h-[400px] bg-white/5 border-white/20 text-white font-mono text-sm"
              />

              {/* Sample Article-Specific Prompts */}
              <div className="mt-6">
                <h4 className="text-white font-medium mb-3">Sample Article-Specific Banner Prompts</h4>
                <div className="space-y-3">
                  {sampleArticlePrompts.map((prompt, index) => (
                    <div key={index} className="bg-white/5 rounded-lg p-3 border border-white/10">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-gray-400">Sample #{index + 1}</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => copyToClipboard(prompt, `sample prompt ${index + 1}`)}
                          className="text-white hover:bg-white/10 h-8 px-2"
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                      <p className="text-sm text-gray-300 font-mono">{prompt}</p>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>
          </Tabs>

          {/* User Data Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="text-white font-medium">Website Analysis</h4>
              <div className="text-sm text-gray-300">
                {user.website_analysis_data && Object.keys(user.website_analysis_data).length > 0 ? (
                  <pre className="bg-white/5 p-2 rounded text-xs overflow-auto max-h-32">
                    {JSON.stringify(user.website_analysis_data, null, 2)}
                  </pre>
                ) : (
                  <p className="text-gray-500">No website analysis data</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-white font-medium">Strategy Settings</h4>
              <div className="text-sm text-gray-300">
                {user.strategy_settings ? (
                  <pre className="bg-white/5 p-2 rounded text-xs overflow-auto max-h-32">
                    {JSON.stringify(user.strategy_settings, null, 2)}
                  </pre>
                ) : (
                  <p className="text-gray-500">No strategy settings configured</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default UserPromptModal;
