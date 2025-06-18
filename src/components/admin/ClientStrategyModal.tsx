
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
  // For clients table, we need to build a basic prompt since it doesn't have full strategy settings
  const buildAIPrompt = () => {
    let prompt = "You are a professional content creator. Generate a high-quality article based on the following client preferences:\n\n";
    
    if (client.tone) {
      prompt += `Communication Style: ${client.tone}\n`;
    }
    
    if (client.content_length) {
      prompt += `Content Length: ${client.content_length}\n`;
    }
    
    if (client.language_level) {
      prompt += `Language Level: ${client.language_level}\n`;
    }
    
    if (client.disallowed_topics && client.disallowed_topics.length > 0) {
      prompt += `Avoid Topics: ${client.disallowed_topics.join(', ')}\n`;
    }
    
    if (client.cta_text && client.cta_link) {
      prompt += `Call to Action: "${client.cta_text}" linking to ${client.cta_link}\n`;
    }
    
    prompt += "\nGenerate engaging, valuable content that addresses these specifications.";
    
    return prompt;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] bg-slate-900 border-white/10">
        <DialogHeader>
          <DialogTitle className="text-white text-xl">
            {client?.name} - Content Strategy & AI Prompt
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
                    <span className="text-white mr-2">{client?.name}</span>
                  </div>
                  <div>
                    <span className="text-gray-400">אימייל:</span>
                    <span className="text-white mr-2">{client?.email}</span>
                  </div>
                  <div>
                    <span className="text-gray-400">תוכנית:</span>
                    <span className="text-white mr-2">{client?.plan_tier || 'לא הוגדר'}</span>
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
                    <div className="text-gray-400 text-xs mb-1">סגנון תקשורת</div>
                    <Badge className="bg-green-500/20 text-green-400">
                      {client.tone || 'לא הוגדר'}
                    </Badge>
                  </div>
                  <div>
                    <div className="text-gray-400 text-xs mb-1">אורך תוכן</div>
                    <Badge className="bg-purple-500/20 text-purple-400">
                      {client.content_length || 'לא הוגדר'}
                    </Badge>
                  </div>
                  <div>
                    <div className="text-gray-400 text-xs mb-1">רמת שפה</div>
                    <Badge className="bg-orange-500/20 text-orange-400">
                      {client.language_level || 'לא הוגדר'}
                    </Badge>
                  </div>
                  <div>
                    <div className="text-gray-400 text-xs mb-1">מגבלת מאמרים חודשית</div>
                    <Badge className="bg-blue-500/20 text-blue-400">
                      {client.monthly_article_limit || 'לא הוגדר'}
                    </Badge>
                  </div>
                </div>
                
                {client.disallowed_topics && client.disallowed_topics.length > 0 && (
                  <div>
                    <div className="text-gray-400 text-xs mb-2">נושאים אסורים</div>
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
                    קריאה לפעולה
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-400">טקסט:</span>
                      <span className="text-white mr-2">{client.cta_text || 'לא הוגדר'}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">קישור:</span>
                      <span className="text-white mr-2">{client.cta_link || 'לא הוגדר'}</span>
                    </div>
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
