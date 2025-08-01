import React, { useState, useEffect } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle 
} from '@/components/ui/dialog';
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
  
  // Custom alert state
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    title: '',
    message: '',
    type: 'info' as const
  });

  useEffect(() => {
    if (user) {
      const userPrompt = user.custom_prompt || '';
      setPrompt(userPrompt);
      setOriginalPrompt(userPrompt);
      setHasChanges(false);
    }
  }, [user]);

  useEffect(() => {
    setHasChanges(prompt !== originalPrompt);
  }, [prompt, originalPrompt]);

  const handleSave = async () => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      await onSave(user.user_id, prompt);
      setOriginalPrompt(prompt);
      setHasChanges(false);
      toast({
        title: "Prompt Saved",
        description: `Successfully updated prompt for ${user.full_name}`,
      });
    } catch (error) {
      console.error('Error saving prompt:', error);
      toast({
        title: "Save Failed",
        description: "Failed to save the prompt. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const showAlert = (title: string, message: string, type: 'info' | 'warning' | 'error' | 'success' = 'info') => {
    setAlertConfig({ title, message, type });
    setAlertOpen(true);
  };

  const handleReset = async () => {
    if (!user) return;
    
    showAlert(
      'Reset Prompt',
      `Are you sure you want to reset ${user.full_name}'s prompt to default? This action cannot be undone.`,
      'warning'
    );
  };

  const confirmReset = async () => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      await onReset(user.user_id);
      setPrompt('');
      setOriginalPrompt('');
      setHasChanges(false);
      toast({
        title: "Prompt Reset",
        description: `Successfully reset prompt for ${user.full_name} to default`,
      });
    } catch (error) {
      console.error('Error resetting prompt:', error);
      toast({
        title: "Reset Failed",
        description: "Failed to reset the prompt. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getVariables = () => {
    const variables: string[] = [];
    const variableRegex = /\{\{([^}]+)\}\}/g;
    let match;
    while ((match = variableRegex.exec(prompt)) !== null) {
      if (!variables.includes(match[1])) {
        variables.push(match[1]);
      }
    }
    return variables;
  };

  const getPromptWithVariables = () => {
    return prompt.replace(/\{\{([^}]+)\}\}/g, '<span class="bg-blue-500/20 text-blue-300 px-1 rounded">{{$1}}</span>');
  };

  if (!user) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] bg-gray-900 border-white/20 text-white overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-xl text-white flex items-center gap-2">
            {mode === 'view' ? <Eye className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
            {mode === 'view' ? 'View' : 'Edit'} User Prompt
          </DialogTitle>
          <DialogDescription className="text-gray-300">
            {mode === 'view' 
              ? 'Viewing prompt configuration for this user'
              : 'Edit the custom prompt that will be used for this user\'s article generation'
            }
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-auto space-y-6">
          {/* User Info Header */}
          <div className="bg-white/5 rounded-lg p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center gap-3">
                <User className="w-5 h-5 text-blue-400" />
                <div>
                  <div className="font-medium text-white">{user.full_name}</div>
                  <div className="text-sm text-gray-400">Full Name</div>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-green-400" />
                <div>
                  <div className="font-medium text-white">{user.email}</div>
                  <div className="text-sm text-gray-400">Email Address</div>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <Building className="w-5 h-5 text-orange-400" />
                <div>
                  <div className="font-medium text-white">{user.company || 'No company'}</div>
                  <div className="text-sm text-gray-400">Company</div>
                </div>
              </div>
            </div>
          </div>

          {/* Prompt Status */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-white font-medium">Prompt Status:</span>
                {user.custom_prompt ? (
                  <Badge className="bg-green-500/20 text-green-400 border-green-500/50">
                    Custom Prompt Active
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-gray-400 border-gray-400/50">
                    Using Platform Default
                  </Badge>
                )}
              </div>
              
              <div className="flex items-center gap-2">
                <span className="text-gray-400 text-sm">Length:</span>
                <Badge variant="outline" className="text-blue-400 border-blue-400/50">
                  {prompt.length} characters
                </Badge>
              </div>
            </div>

            {mode === 'edit' && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowPreview(!showPreview)}
                  className="border-white/20 text-white hover:bg-white/10"
                >
                  <Code className="w-4 h-4 mr-2" />
                  {showPreview ? 'Hide Preview' : 'Show Preview'}
                </Button>
              </div>
            )}
          </div>

          {/* Prompt Editor */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-white font-medium">
                {mode === 'view' ? 'Current Prompt' : 'Edit Prompt'}
              </label>
              {mode === 'edit' && hasChanges && (
                <div className="flex items-center gap-2 text-amber-400 text-sm">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Unsaved changes</span>
                </div>
              )}
            </div>
            
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={DEFAULT_PROMPT}
              className="min-h-[300px] bg-slate-900/50 border-white/20 text-white resize-none font-mono text-sm leading-relaxed"
              readOnly={mode === 'view'}
            />
            
            {prompt.length === 0 && mode === 'edit' && (
              <Alert className="bg-blue-500/10 border-blue-500/20">
                <AlertTriangle className="h-4 w-4 text-blue-400" />
                <AlertDescription className="text-blue-200">
                  Empty prompt will use platform default. Add custom instructions to override default behavior.
                </AlertDescription>
              </Alert>
            )}
          </div>

          {/* Preview Section */}
          {showPreview && prompt && (
            <div className="space-y-3">
              <Separator className="bg-white/10" />
              <div className="space-y-2">
                <label className="text-white font-medium">Preview with Variables Highlighted</label>
                <div 
                  className="bg-slate-900/50 border border-white/20 rounded-lg p-4 text-sm leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: getPromptWithVariables() }}
                />
              </div>
            </div>
          )}

          {/* Variables Section */}
          {getVariables().length > 0 && (
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
              <h4 className="text-blue-300 font-medium mb-2">Variables Found in Prompt</h4>
              <div className="flex flex-wrap gap-2">
                {getVariables().map((variable, index) => (
                  <Badge key={index} variant="outline" className="text-blue-300 border-blue-300/50 bg-blue-300/10">
                    {`{{${variable}}}`}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Last Modified Info */}
          <div className="bg-white/5 rounded-lg p-3">
            <div className="text-sm text-gray-400">
              Last modified: {new Date(user.updated_at).toLocaleString()}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-white/10">
          <div className="flex items-center gap-2">
            {mode === 'edit' && user.custom_prompt && (
              <Button
                variant="outline"
                onClick={handleReset}
                disabled={isLoading}
                className="border-red-500/50 text-red-400 hover:bg-red-500/10"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Reset to Default
              </Button>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={onClose}
              className="border-white/20 text-white hover:bg-white/10"
            >
              <X className="w-4 h-4 mr-2" />
              {mode === 'view' ? 'Close' : 'Cancel'}
            </Button>
            
            {mode === 'edit' && (
              <Button
                onClick={handleSave}
                disabled={isLoading || !hasChanges}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isLoading ? (
                  <>
                    <AlertTriangle className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Save Prompt
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>

      {/* Custom Alert */}
      <CustomAlert
        open={alertOpen}
        onOpenChange={setAlertOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        confirmText="Reset"
        cancelText="Cancel"
        onConfirm={confirmReset}
      />
    </Dialog>
  );
};

export default PromptEditorModal;