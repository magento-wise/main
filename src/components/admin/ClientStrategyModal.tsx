
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { User, Target, MessageSquare, Palette, Settings, FileText } from 'lucide-react';

interface ClientStrategyModalProps {
  isOpen: boolean;
  onClose: () => void;
  client: any;
}

const ClientStrategyModal: React.FC<ClientStrategyModalProps> = ({ isOpen, onClose, client }) => {
  const strategySettings = client?.strategy_settings || {};
  
  // Build the AI prompt based on client settings
  const buildAIPrompt = () => {
    const settings = strategySettings;
    let prompt = "You are a professional content creator. Generate a high-quality article based on the following client preferences:\n\n";
    
    if (settings.contentGoal) {
      prompt += `Content Goal: ${settings.contentGoal}\n`;
    }
    
    if (settings.communicationStyle) {
      prompt += `Communication Style: ${settings.communicationStyle}\n`;
    }
    
    if (settings.audienceProfile) {
      prompt += `Target Audience: ${settings.audienceProfile.ageGroup || 'General'} (${settings.audienceProfile.professionalLevel || 'Mixed'})\n`;
    }
    
    if (settings.contentLength) {
      prompt += `Content Length: ${settings.contentLength}\n`;
    }
    
    if (settings.messageStyle && Array.isArray(settings.messageStyle)) {
      prompt += `Message Style: ${settings.messageStyle.join(', ')}\n`;
    }
    
    if (settings.language) {
      prompt += `Language: ${settings.language}\n`;
    }
    
    if (client.audience_challenges && client.audience_challenges.length > 0) {
      prompt += `Audience Challenges: ${client.audience_challenges.join(', ')}\n`;
    }
    
    if (client.audience_aspirations) {
      prompt += `Audience Aspirations: ${client.audience_aspirations}\n`;
    }
    
    if (settings.customPrompt) {
      prompt += `\nCustom Instructions: ${settings.customPrompt}\n`;
    }
    
    prompt += "\nGenerate engaging, valuable content that addresses these specifications.";
    
    return prompt;
  };

  const getVisualElements = () => {
    return strategySettings.visualDesign?.visual_elements || [];
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] bg-slate-900 border-white/10">
        <DialogHeader>
          <DialogTitle className="text-white text-xl">
            {client?.full_name || client?.name} - Content Strategy & AI Prompt
          </DialogTitle>
          <DialogDescription className="text-gray-300">
            הצג את האסטרטגיה המלאה והפרומפט שנשלח ל-AI עבור לקוח זה
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="max-h-[70vh] pr-4">
          <div className="space-y-6">
            
            {/* Client Info */}
            <Card className="bg-white/5 border-white/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-sm flex items-center gap-2">
                  <User className="h-4 w-4" />
                  פרטי לקוח
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-400">שם:</span>
                    <span className="text-white mr-2">{client?.full_name || client?.name}</span>
                  </div>
                  <div>
                    <span className="text-gray-400">אימייל:</span>
                    <span className="text-white mr-2">{client?.email}</span>
                  </div>
                  <div>
                    <span className="text-gray-400">חברה:</span>
                    <span className="text-white mr-2">{client?.company || 'לא הוגדר'}</span>
                  </div>
                  <div>
                    <span className="text-gray-400">אתר:</span>
                    <span className="text-white mr-2">{client?.wordpress_url || 'לא הוגדר'}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Content Strategy */}
            <Card className="bg-white/5 border-white/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-sm flex items-center gap-2">
                  <Target className="h-4 w-4" />
                  אסטרטגיית תוכן
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-gray-400 text-xs mb-1">מטרת התוכן</div>
                    <Badge className="bg-blue-500/20 text-blue-400">
                      {strategySettings.contentGoal || 'לא הוגדר'}
                    </Badge>
                  </div>
                  <div>
                    <div className="text-gray-400 text-xs mb-1">סגנון תקשורת</div>
                    <Badge className="bg-green-500/20 text-green-400">
                      {strategySettings.communicationStyle || 'לא הוגדר'}
                    </Badge>
                  </div>
                  <div>
                    <div className="text-gray-400 text-xs mb-1">אורך תוכן</div>
                    <Badge className="bg-purple-500/20 text-purple-400">
                      {strategySettings.contentLength || 'לא הוגדר'}
                    </Badge>
                  </div>
                  <div>
                    <div className="text-gray-400 text-xs mb-1">שפה</div>
                    <Badge className="bg-orange-500/20 text-orange-400">
                      {strategySettings.language || 'לא הוגדר'}
                    </Badge>
                  </div>
                </div>
                
                {strategySettings.messageStyle && (
                  <div>
                    <div className="text-gray-400 text-xs mb-2">סגנון הודעה</div>
                    <div className="flex flex-wrap gap-1">
                      {strategySettings.messageStyle.map((style: string, index: number) => (
                        <Badge key={index} className="bg-pink-500/20 text-pink-400 text-xs">
                          {style}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Audience Profile */}
            {strategySettings.audienceProfile && (
              <Card className="bg-white/5 border-white/10">
                <CardHeader className="pb-3">
                  <CardTitle className="text-white text-sm flex items-center gap-2">
                    <User className="h-4 w-4" />
                    פרופיל קהל יעד
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-400">קבוצת גיל:</span>
                      <span className="text-white mr-2">{strategySettings.audienceProfile.ageGroup || 'לא הוגדר'}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">רמה מקצועית:</span>
                      <span className="text-white mr-2">{strategySettings.audienceProfile.professionalLevel || 'לא הוגדר'}</span>
                    </div>
                  </div>
                  
                  {client.audience_challenges && client.audience_challenges.length > 0 && (
                    <div>
                      <div className="text-gray-400 text-xs mb-2">אתגרי הקהל</div>
                      <div className="flex flex-wrap gap-1">
                        {client.audience_challenges.map((challenge: string, index: number) => (
                          <Badge key={index} className="bg-red-500/20 text-red-400 text-xs">
                            {challenge}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {client.audience_aspirations && (
                    <div>
                      <div className="text-gray-400 text-xs mb-1">שאיפות הקהל</div>
                      <div className="text-white text-sm bg-white/5 p-2 rounded">
                        {client.audience_aspirations}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Visual Design */}
            {getVisualElements().length > 0 && (
              <Card className="bg-white/5 border-white/10">
                <CardHeader className="pb-3">
                  <CardTitle className="text-white text-sm flex items-center gap-2">
                    <Palette className="h-4 w-4" />
                    עיצוב ויזואלי
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-1">
                    {getVisualElements().map((element: string, index: number) => (
                      <Badge key={index} className="bg-cyan-500/20 text-cyan-400 text-xs">
                        {element}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Custom Prompt */}
            {strategySettings.customPrompt && (
              <Card className="bg-white/5 border-white/10">
                <CardHeader className="pb-3">
                  <CardTitle className="text-white text-sm flex items-center gap-2">
                    <MessageSquare className="h-4 w-4" />
                    הוראות מותאמות אישית
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-white text-sm bg-white/5 p-3 rounded whitespace-pre-wrap">
                    {strategySettings.customPrompt}
                  </div>
                </CardContent>
              </Card>
            )}

            <Separator className="bg-white/10" />

            {/* Final AI Prompt */}
            <Card className="bg-white/5 border-white/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-sm flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  הפרומפט המלא שנשלח ל-AI
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-white text-sm bg-slate-800 p-4 rounded border border-white/10 whitespace-pre-wrap font-mono">
                  {buildAIPrompt()}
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
