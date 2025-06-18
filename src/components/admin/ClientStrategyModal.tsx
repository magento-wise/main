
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
            View the complete strategy and AI prompt used for this client
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="max-h-[70vh] pr-4">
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

            {/* Content Strategy */}
            <Card className="bg-white/5 border-white/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-sm flex items-center gap-2">
                  <Target className="h-4 w-4" />
                  Content Strategy
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-gray-400 text-xs mb-1">Communication Style</div>
                    <Badge className="bg-green-500/20 text-green-400">
                      {client.tone || 'Not set'}
                    </Badge>
                  </div>
                  <div>
                    <div className="text-gray-400 text-xs mb-1">Content Length</div>
                    <Badge className="bg-purple-500/20 text-purple-400">
                      {client.content_length || 'Not set'}
                    </Badge>
                  </div>
                  <div>
                    <div className="text-gray-400 text-xs mb-1">Language Level</div>
                    <Badge className="bg-orange-500/20 text-orange-400">
                      {client.language_level || 'Not set'}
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

            {/* Final AI Prompt */}
            <Card className="bg-white/5 border-white/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-sm flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Complete AI Prompt Sent to AI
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
