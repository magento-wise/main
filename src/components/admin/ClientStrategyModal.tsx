import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { User, Target, MessageSquare, Palette, Settings, FileText, Brain, Users, Zap } from 'lucide-react';

interface ClientStrategyModalProps {
  isOpen: boolean;
  onClose: () => void;
  client: any;
}

const ClientStrategyModal: React.FC<ClientStrategyModalProps> = ({ isOpen, onClose, client }) => {
  // Build comprehensive AI prompt from all available client settings
  const buildComprehensiveAIPrompt = () => {
    let prompt = "You are a professional content creator and marketing strategist. Generate high-quality, engaging content based on the following comprehensive client strategy and preferences:\n\n";
    
    // Client Information
    prompt += "=== CLIENT PROFILE ===\n";
    prompt += `Business Name: ${client.name}\n`;
    prompt += `Industry Context: Based on website ${client.wordpress_url || 'Not provided'}\n\n`;
    
    // Strategy Settings from Content Strategy Wizard
    if (client.strategy_settings) {
      const strategy = client.strategy_settings;
      
      prompt += "=== CONTENT STRATEGY ===\n";
      
      // Content Goals
      if (strategy.contentGoal) {
        prompt += `Primary Content Goal: ${strategy.contentGoal}\n`;
        const goalDescriptions = {
          'brandBuilding': 'Focus on storytelling, brand authority, and building trust with the audience',
          'leadGeneration': 'Maximize conversions with clear CTAs and lead capture opportunities',
          'seoFocus': 'Prioritize keyword optimization and search engine visibility',
          'communityBuilding': 'Encourage engagement, interaction, and community participation',
          'education': 'Provide valuable teaching content and how-to guidance'
        };
        if (goalDescriptions[strategy.contentGoal]) {
          prompt += `Goal Strategy: ${goalDescriptions[strategy.contentGoal]}\n`;
        }
      }
      
      // LLMO Optimization
      if (strategy.enableLLMO) {
        prompt += "LLMO Optimization: ENABLED - Structure content for AI quotability with:\n";
        prompt += "- Natural brand mentions (2-3 times per article)\n";
        prompt += "- Expert-tone content suitable for professional guidance\n";
        prompt += "- FAQ sections for common user queries\n";
        prompt += "- Comparison frameworks and solution spotlights\n";
        prompt += "- Include 'Why this matters', 'Top considerations', 'Solution spotlight' sections\n";
      }
      
      // Message Psychology & Communication Style
      if (strategy.messageStyle && strategy.messageStyle.length > 0) {
        prompt += `Message Psychology: ${strategy.messageStyle.join(', ')}\n`;
        const styleGuidance = {
          'emotional': 'Use emotional appeals and transformative language',
          'rational': 'Include data, statistics, and logical arguments',
          'inspirational': 'Motivate and encourage with success stories',
          'humorous': 'Add appropriate humor and entertaining elements',
          'educational': 'Focus on teaching and explaining concepts clearly',
          'authoritative': 'Use expert positioning and industry credibility'
        };
        strategy.messageStyle.forEach(style => {
          if (styleGuidance[style]) {
            prompt += `- ${styleGuidance[style]}\n`;
          }
        });
      }
      
      if (strategy.communicationStyle) {
        prompt += `Communication Style: ${strategy.communicationStyle}\n`;
      }
      
      // Audience Demographics
      if (strategy.audienceProfile) {
        prompt += "\n=== TARGET AUDIENCE ===\n";
        const audience = strategy.audienceProfile;
        prompt += `Age Group: ${audience.ageGroup || 'Not specified'}\n`;
        prompt += `Gender Focus: ${audience.genderFocus || 'Neutral'}\n`;
        prompt += `Income Level: ${audience.incomeLevel || 'Mixed'}\n`;
        prompt += `Education Level: ${audience.education || 'Mixed'}\n`;
        prompt += `Professional Level: ${audience.professionalLevel || 'Mixed'}\n`;
        prompt += `Company Size: ${audience.companySize || 'Mixed'}\n`;
        prompt += `Tech Savviness: ${audience.techSavviness || 'Comfortable'}\n`;
        prompt += `Lifestyle: ${audience.lifestyle || 'Balanced'}\n`;
      }
      
      // Content Structure & Format
      prompt += "\n=== CONTENT STRUCTURE ===\n";
      if (strategy.contentDepth) {
        prompt += `Content Depth: ${strategy.contentDepth}\n`;
      }
      if (strategy.contentLength) {
        prompt += `Content Length: ${strategy.contentLength}\n`;
        const lengthGuidance = {
          'short': 'Aim for 800-1200 words - concise and focused',
          'medium': 'Aim for 1200-1800 words - comprehensive coverage',
          'long': 'Aim for 2000+ words - in-depth analysis and examples'
        };
        if (lengthGuidance[strategy.contentLength]) {
          prompt += `Length Guidance: ${lengthGuidance[strategy.contentLength]}\n`;
        }
      }
      if (strategy.campaignStrategy) {
        prompt += `Campaign Strategy: ${strategy.campaignStrategy}\n`;
      }
      if (strategy.language) {
        prompt += `Language: ${strategy.language}\n`;
      }
      
      // Visual Design Preferences
      if (strategy.visualDesign) {
        prompt += "\n=== VISUAL STYLE GUIDANCE ===\n";
        const visual = strategy.visualDesign;
        if (visual.brand_color_1) {
          prompt += `Primary Brand Color: ${visual.brand_color_1}\n`;
        }
        if (visual.brand_color_2) {
          prompt += `Secondary Brand Color: ${visual.brand_color_2}\n`;
        }
        if (visual.design_style) {
          prompt += `Design Style: ${visual.design_style}\n`;
        }
        if (visual.visual_mood) {
          prompt += `Visual Mood: ${visual.visual_mood}\n`;
        }
        if (visual.business_industry) {
          prompt += `Industry Context: ${visual.business_industry}\n`;
        }
      }
      
      // Custom Instructions
      if (strategy.customPrompt && strategy.customPrompt.trim()) {
        prompt += "\n=== CUSTOM INSTRUCTIONS ===\n";
        prompt += `${strategy.customPrompt}\n`;
      }
    }
    
    // Legacy client table settings
    prompt += "\n=== ADDITIONAL PREFERENCES ===\n";
    if (client.tone) {
      prompt += `Overall Tone: ${client.tone}\n`;
    }
    if (client.content_length) {
      prompt += `Content Length Preference: ${client.content_length}\n`;
    }
    if (client.language_level) {
      prompt += `Language Complexity: ${client.language_level}\n`;
    }
    if (client.disallowed_topics && client.disallowed_topics.length > 0) {
      prompt += `Forbidden Topics: ${client.disallowed_topics.join(', ')}\n`;
    }
    
    // Call to Action
    if (client.cta_text && client.cta_link) {
      prompt += "\n=== CALL TO ACTION ===\n";
      prompt += `CTA Text: "${client.cta_text}"\n`;
      prompt += `CTA Link: ${client.cta_link}\n`;
      prompt += "Include this call-to-action naturally within the content.\n";
    }
    
    prompt += "\n=== CONTENT GENERATION INSTRUCTIONS ===\n";
    prompt += "Generate engaging, valuable content that:\n";
    prompt += "- Addresses the specified content goals and strategy\n";
    prompt += "- Matches the target audience demographics and preferences\n";
    prompt += "- Uses the appropriate communication style and message psychology\n";
    prompt += "- Follows the content structure and length guidelines\n";
    prompt += "- Incorporates visual design preferences where relevant\n";
    prompt += "- Avoids forbidden topics completely\n";
    prompt += "- Includes natural brand mentions and CTAs when specified\n";
    prompt += "- Maintains consistency with the overall brand voice and strategy\n";
    
    return prompt;
  };

  const getStrategyBadgeColor = (type: string) => {
    const colors = {
      'brandBuilding': 'bg-purple-500/20 text-purple-400',
      'leadGeneration': 'bg-green-500/20 text-green-400',
      'seoFocus': 'bg-blue-500/20 text-blue-400',
      'communityBuilding': 'bg-orange-500/20 text-orange-400',
      'education': 'bg-cyan-500/20 text-cyan-400'
    };
    return colors[type] || 'bg-gray-500/20 text-gray-400';
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[90vh] bg-slate-900 border-white/10">
        <DialogHeader>
          <DialogTitle className="text-white text-xl">
            {client?.name} - Complete Content Strategy & AI Prompt
          </DialogTitle>
          <DialogDescription className="text-gray-300">
            View the comprehensive strategy configuration and complete AI prompt used for this client
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="max-h-[75vh] pr-4">
          <div className="space-y-6">
            
            {/* Client Info */}
            <Card className="bg-white/5 border-white/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-sm flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Client Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-400">Name:</span>
                    <span className="text-white ml-2">{client?.name}</span>
                  </div>
                  <div>
                    <span className="text-gray-400">Email:</span>
                    <span className="text-white ml-2">{client?.email}</span>
                  </div>
                  <div>
                    <span className="text-gray-400">Plan:</span>
                    <span className="text-white ml-2">{client?.plan_tier || 'Not set'}</span>
                  </div>
                  <div>
                    <span className="text-gray-400">Website:</span>
                    <span className="text-white ml-2">{client?.wordpress_url || 'Not configured'}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Content Strategy from Wizard */}
            {client.strategy_settings && (
              <>
                <Card className="bg-white/5 border-white/10">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-white text-sm flex items-center gap-2">
                      <Target className="h-4 w-4" />
                      Content Goals & Strategy
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {client.strategy_settings.contentGoal && (
                      <div>
                        <div className="text-gray-400 text-xs mb-1">Primary Content Goal</div>
                        <Badge className={getStrategyBadgeColor(client.strategy_settings.contentGoal)}>
                          {client.strategy_settings.contentGoal}
                        </Badge>
                      </div>
                    )}
                    
                    {client.strategy_settings.enableLLMO && (
                      <div>
                        <div className="text-gray-400 text-xs mb-1">LLMO Optimization</div>
                        <Badge className="bg-cyan-500/20 text-cyan-400">
                          <Zap className="h-3 w-3 mr-1" />
                          Enabled - AI Quotability Optimized
                        </Badge>
                      </div>
                    )}
                    
                    {client.strategy_settings.customPrompt && (
                      <div>
                        <div className="text-gray-400 text-xs mb-1">Custom Instructions</div>
                        <div className="text-white text-sm bg-slate-800 p-3 rounded border border-white/10">
                          {client.strategy_settings.customPrompt}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card className="bg-white/5 border-white/10">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-white text-sm flex items-center gap-2">
                      <Brain className="h-4 w-4" />
                      Message Psychology & Voice
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {client.strategy_settings.messageStyle && client.strategy_settings.messageStyle.length > 0 && (
                      <div>
                        <div className="text-gray-400 text-xs mb-2">Message Psychology Styles</div>
                        <div className="flex flex-wrap gap-1">
                          {client.strategy_settings.messageStyle.map((style: string, index: number) => (
                            <Badge key={index} className="bg-purple-500/20 text-purple-400 text-xs">
                              {style}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    <div className="grid grid-cols-2 gap-4">
                      {client.strategy_settings.communicationStyle && (
                        <div>
                          <div className="text-gray-400 text-xs mb-1">Communication Style</div>
                          <Badge className="bg-blue-500/20 text-blue-400">
                            {client.strategy_settings.communicationStyle}
                          </Badge>
                        </div>
                      )}
                      
                      {client.strategy_settings.language && (
                        <div>
                          <div className="text-gray-400 text-xs mb-1">Language</div>
                          <Badge className="bg-green-500/20 text-green-400">
                            {client.strategy_settings.language}
                          </Badge>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {client.strategy_settings.audienceProfile && (
                  <Card className="bg-white/5 border-white/10">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-white text-sm flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        Target Audience Demographics
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <div className="text-gray-400 text-xs mb-1">Age Group</div>
                          <Badge className="bg-orange-500/20 text-orange-400">
                            {client.strategy_settings.audienceProfile.ageGroup}
                          </Badge>
                        </div>
                        <div>
                          <div className="text-gray-400 text-xs mb-1">Professional Level</div>
                          <Badge className="bg-purple-500/20 text-purple-400">
                            {client.strategy_settings.audienceProfile.professionalLevel}
                          </Badge>
                        </div>
                        <div>
                          <div className="text-gray-400 text-xs mb-1">Company Size</div>
                          <Badge className="bg-blue-500/20 text-blue-400">
                            {client.strategy_settings.audienceProfile.companySize}
                          </Badge>
                        </div>
                        <div>
                          <div className="text-gray-400 text-xs mb-1">Tech Savviness</div>
                          <Badge className="bg-green-500/20 text-green-400">
                            {client.strategy_settings.audienceProfile.techSavviness}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                <Card className="bg-white/5 border-white/10">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-white text-sm flex items-center gap-2">
                      <Settings className="h-4 w-4" />
                      Content Structure & Format
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      {client.strategy_settings.contentDepth && (
                        <div>
                          <div className="text-gray-400 text-xs mb-1">Content Depth</div>
                          <Badge className="bg-cyan-500/20 text-cyan-400">
                            {client.strategy_settings.contentDepth}
                          </Badge>
                        </div>
                      )}
                      
                      {client.strategy_settings.contentLength && (
                        <div>
                          <div className="text-gray-400 text-xs mb-1">Content Length</div>
                          <Badge className="bg-purple-500/20 text-purple-400">
                            {client.strategy_settings.contentLength}
                          </Badge>
                        </div>
                      )}
                      
                      {client.strategy_settings.campaignStrategy && (
                        <div>
                          <div className="text-gray-400 text-xs mb-1">Campaign Strategy</div>
                          <Badge className="bg-orange-500/20 text-orange-400">
                            {client.strategy_settings.campaignStrategy}
                          </Badge>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {client.strategy_settings.visualDesign && (
                  <Card className="bg-white/5 border-white/10">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-white text-sm flex items-center gap-2">
                        <Palette className="h-4 w-4" />
                        Visual Design & Brand Identity
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        {client.strategy_settings.visualDesign.brand_color_1 && (
                          <div>
                            <div className="text-gray-400 text-xs mb-1">Primary Brand Color</div>
                            <div className="flex items-center gap-2">
                              <div 
                                className="w-4 h-4 rounded border border-white/20" 
                                style={{ backgroundColor: client.strategy_settings.visualDesign.brand_color_1 }}
                              ></div>
                              <span className="text-white text-sm">{client.strategy_settings.visualDesign.brand_color_1}</span>
                            </div>
                          </div>
                        )}
                        
                        {client.strategy_settings.visualDesign.design_style && (
                          <div>
                            <div className="text-gray-400 text-xs mb-1">Design Style</div>
                            <Badge className="bg-purple-500/20 text-purple-400">
                              {client.strategy_settings.visualDesign.design_style}
                            </Badge>
                          </div>
                        )}
                        
                        {client.strategy_settings.visualDesign.business_industry && (
                          <div>
                            <div className="text-gray-400 text-xs mb-1">Industry</div>
                            <Badge className="bg-blue-500/20 text-blue-400">
                              {client.strategy_settings.visualDesign.business_industry}
                            </Badge>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            )}

            {/* Legacy Settings */}
            <Card className="bg-white/5 border-white/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-sm flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  Additional Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-gray-400 text-xs mb-1">Overall Tone</div>
                    <Badge className="bg-green-500/20 text-green-400">
                      {client.tone || 'Not set'}
                    </Badge>
                  </div>
                  <div>
                    <div className="text-gray-400 text-xs mb-1">Monthly Article Limit</div>
                    <Badge className="bg-blue-500/20 text-blue-400">
                      {client.monthly_article_limit || 'Not set'}
                    </Badge>
                  </div>
                </div>
                
                {client.disallowed_topics && client.disallowed_topics.length > 0 && (
                  <div>
                    <div className="text-gray-400 text-xs mb-2">Forbidden Topics</div>
                    <div className="flex flex-wrap gap-1">
                      {client.disallowed_topics.map((topic: string, index: number) => (
                        <Badge key={index} className="bg-red-500/20 text-red-400 text-xs">
                          {topic}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Call to Action */}
            {(client.cta_text || client.cta_link) && (
              <Card className="bg-white/5 border-white/10">
                <CardHeader className="pb-3">
                  <CardTitle className="text-white text-sm flex items-center gap-2">
                    <MessageSquare className="h-4 w-4" />
                    Call to Action
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-400">Text:</span>
                      <span className="text-white ml-2">{client.cta_text || 'Not set'}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">Link:</span>
                      <span className="text-white ml-2">{client.cta_link || 'Not set'}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <Separator className="bg-white/10" />

            {/* Complete AI Prompt */}
            <Card className="bg-white/5 border-white/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-sm flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Complete AI Prompt Sent to AI Generator
                </CardTitle>
                <CardDescription className="text-gray-300">
                  This is the comprehensive prompt that includes all user strategy configurations
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-white text-sm bg-slate-800 p-4 rounded border border-white/10 whitespace-pre-wrap font-mono max-h-96 overflow-y-auto">
                  {buildComprehensiveAIPrompt()}
                </div>
              </CardContent>
            </Card>

          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

export default ClientStrategyModal;
