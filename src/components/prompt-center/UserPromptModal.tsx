
import React from 'react';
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
import { Copy, Globe, Settings, Target } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { generateUserPrompt } from './utils/promptGenerator';

interface UserPromptModalProps {
  user: any;
  isOpen: boolean;
  onClose: () => void;
}

const UserPromptModal: React.FC<UserPromptModalProps> = ({ user, isOpen, onClose }) => {
  const { toast } = useToast();
  
  const generatedPrompt = generateUserPrompt(user);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedPrompt);
    toast({
      title: "Copied to clipboard",
      description: "The prompt has been copied to your clipboard",
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] bg-slate-900 border-white/10">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Target className="h-5 w-5 text-purple-400" />
            Article Writing Prompt for {user.full_name || user.email}
          </DialogTitle>
          <DialogDescription className="text-gray-300">
            Personalized prompt based on user's website analysis and content strategy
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
          </div>

          {/* Generated Prompt */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Generated Prompt</h3>
              <Button
                size="sm"
                variant="outline"
                onClick={copyToClipboard}
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                <Copy className="h-4 w-4 mr-2" />
                Copy Prompt
              </Button>
            </div>
            
            <Textarea
              value={generatedPrompt}
              readOnly
              className="min-h-[400px] bg-white/5 border-white/20 text-white font-mono text-sm"
            />
          </div>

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
