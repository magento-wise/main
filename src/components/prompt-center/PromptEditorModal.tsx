import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  User, 
  Building, 
  Mail, 
  Save, 
  X, 
  RotateCcw, 
  Eye, 
  Code,
  AlertTriangle,
  FileText
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import CustomAlert from '@/components/ui/custom-alert';

interface UserPromptData {
  user_id: string;
  email: string;
  full_name: string;
  company: string | null;
  custom_prompt: string | null;
  updated_at: string;
  strategy_settings: any;
  prompt_length: number;
}

interface PromptEditorModalProps {
  user: UserPromptData | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (userId: string, prompt: string) => Promise<void>;
  onReset: (userId: string) => Promise<void>;
  mode: 'view' | 'edit';
}

const DEFAULT_PROMPT = `Add custom instructions for your content... 

Suggestions:
• Include specific links to embed in articles
• Add brand-specific terminology or phrases
• Specify target keywords or topics to focus on
• Include calls-to-action preferences
• Add formatting requirements (bullet points, numbered lists, etc.)
• Specify sources or references to include
• Custom tone adjustments for your brand voice`;

const PromptEditorModal: React.FC<PromptEditorModalProps> = ({
  user,
  isOpen,
  onClose,
  onSave,
  onReset,
  mode
}) => {
  const [prompt, setPrompt] = useState('');
  const [originalPrompt, setOriginalPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (user?.custom_prompt) {
      setPrompt(user.custom_prompt);
      setOriginalPrompt(user.custom_prompt);
    } else {
      setPrompt(DEFAULT_PROMPT);
      setOriginalPrompt(DEFAULT_PROMPT);
    }
  }, [user]);

  useEffect(() => {
    setHasChanges(prompt !== originalPrompt);
  }, [prompt, originalPrompt]);

  const handleSave = async () => {
    if (!user) return;
    
    setIsLoading(true);
    await onSave(user.user_id, prompt);
    setIsLoading(false);
    onClose();
  };

  const handleReset = async () => {
    if (!user) return;
    
    setIsLoading(true);
    await onReset(user.user_id);
    setIsLoading(false);
    onClose();
  };

  if (!user) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {mode === 'view' ? 'View User Prompt' : 'Edit User Prompt'}
          </DialogTitle>
          <DialogDescription>
            Manage the custom content prompt for: <strong>{user.full_name}</strong>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Badge variant="outline">
            <User className="w-3 h-3 mr-1" /> {user.full_name}
          </Badge>
          <Badge variant="outline">
            <Mail className="w-3 h-3 mr-1" /> {user.email}
          </Badge>
          {user.company && (
            <Badge variant="outline">
              <Building className="w-3 h-3 mr-1" /> {user.company}
            </Badge>
          )}
        </div>

        <Separator />

        <Textarea
          disabled={mode === 'view'}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          className="min-h-[180px]"
        />

        <div className="flex justify-between mt-4">
          <div className="space-x-2">
            <Button 
              variant="ghost" 
              onClick={() => setPrompt(DEFAULT_PROMPT)}
            >
              <RotateCcw className="w-4 h-4 mr-1" /> Default
            </Button>
            <Button
              variant="destructive"
              onClick={handleReset}
              disabled={isLoading}
            >
              <X className="w-4 h-4 mr-1" /> Reset
            </Button>
          </div>

          <div className="space-x-2">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            {mode === 'edit' && (
              <Button 
                onClick={handleSave} 
                disabled={isLoading || !hasChanges}
              >
                <Save className="w-4 h-4 mr-1" /> Save
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PromptEditorModal;