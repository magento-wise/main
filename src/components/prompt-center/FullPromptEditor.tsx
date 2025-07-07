import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { 
  FileText, 
  Save, 
  RotateCcw, 
  Download, 
  Upload,
  Check,
  AlertCircle 
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { generateUserPrompt } from './utils/promptGenerator';

const FullPromptEditor = () => {
  const [fullPrompt, setFullPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [originalPrompt, setOriginalPrompt] = useState('');

  useEffect(() => {
    loadFullPrompt();
  }, []);

  const loadFullPrompt = async () => {
    try {
      setIsLoading(true);
      
      // First, try to load saved custom prompt
      const { data: ownerConfigArray, error: configError } = await supabase
        .from('owner_config')
        .select('global_settings')
        .order('created_at', { ascending: false })
        .limit(1);

      const ownerConfig = ownerConfigArray?.[0];

      if (!configError && ownerConfig?.global_settings) {
        const globalSettings = ownerConfig.global_settings as Record<string, any>;
        const savedFullPrompt = globalSettings?.full_user_prompt;
        
        if (savedFullPrompt && typeof savedFullPrompt === 'string') {
          setFullPrompt(savedFullPrompt);
          setOriginalPrompt(savedFullPrompt);
          setIsLoading(false);
          return;
        }
      }

      // If no saved prompt, generate from a sample user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data: customers, error: customerError } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', user.id)
        .limit(1);

      if (customerError) throw customerError;

      let sampleUser: any = {
        company: 'Sample Company',
        wordpress_url: 'https://example.com',
        strategy_settings: {
          language: 'Hebrew',
          contentGoal: 'brandBuilding',
          communicationStyle: 'professional',
          contentDepth: 'medium',
          contentLength: 'medium'
        },
        website_analysis_data: {
          brandPersonality: 'professional',
          brandColors: ['#2563eb', '#dc2626']
        },
        audience_challenges: [],
        audience_aspirations: null,
        wordpress_default_category: null,
        publishing_mode: 'manual',
        automation_status: 'active'
      };

      if (customers && customers.length > 0) {
        const customerData = customers[0];
        sampleUser = {
          ...sampleUser,
          company: customerData.company || sampleUser.company,
          wordpress_url: customerData.wordpress_url || sampleUser.wordpress_url,
          strategy_settings: (customerData.strategy_settings && typeof customerData.strategy_settings === 'object' && !Array.isArray(customerData.strategy_settings)) 
            ? customerData.strategy_settings as any 
            : sampleUser.strategy_settings,
          website_analysis_data: (customerData.website_analysis_data && typeof customerData.website_analysis_data === 'object' && !Array.isArray(customerData.website_analysis_data)) 
            ? customerData.website_analysis_data as any 
            : sampleUser.website_analysis_data,
          audience_challenges: customerData.audience_challenges || [],
          audience_aspirations: customerData.audience_aspirations || null,
          wordpress_default_category: customerData.wordpress_default_category || null,
          publishing_mode: customerData.publishing_mode || 'manual',
          automation_status: customerData.automation_status || 'active'
        };
      }

      const generatedPrompt = await generateUserPrompt(sampleUser);
      setFullPrompt(generatedPrompt);
      setOriginalPrompt(generatedPrompt);
    } catch (error) {
      console.error('Error loading prompt:', error);
      toast({
        title: "Error",
        description: "Failed to load prompt. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePromptChange = (value: string) => {
    setFullPrompt(value);
    setHasChanges(value !== originalPrompt);
  };

  const resetToGenerated = () => {
    setFullPrompt(originalPrompt);
    setHasChanges(false);
    toast({
      title: "Prompt Reset",
      description: "Prompt has been reset to the generated version.",
    });
  };

  const savePrompt = async () => {
    setIsSaving(true);
    try {
      // Save to owner_config
      const { data: existingConfigArray, error: selectError } = await supabase
        .from('owner_config')
        .select('id, global_settings')
        .order('created_at', { ascending: false })
        .limit(1);

      const existingConfig = existingConfigArray?.[0];

      const currentSettings = (existingConfig?.global_settings as Record<string, any>) || {};
      const updateData = {
        global_settings: {
          ...currentSettings,
          full_user_prompt: fullPrompt
        }
      };

      if (selectError && selectError.code === 'PGRST116') {
        // No config exists, create one
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('User not authenticated');

        const { error: insertError } = await supabase
          .from('owner_config')
          .insert({
            owner_user_id: user.id,
            ...updateData
          });

        if (insertError) throw insertError;
      } else if (existingConfig) {
        // Update existing config
        const { error: updateError } = await supabase
          .from('owner_config')
          .update(updateData)
          .eq('id', existingConfig.id);

        if (updateError) throw updateError;
      }

      setOriginalPrompt(fullPrompt);
      setHasChanges(false);
      toast({
        title: "Prompt Saved",
        description: "Full user prompt has been saved successfully.",
      });
    } catch (error) {
      console.error('Error saving prompt:', error);
      toast({
        title: "Save Failed",
        description: "Failed to save the prompt. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const downloadPrompt = () => {
    const blob = new Blob([fullPrompt], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `user-prompt-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast({
      title: "Prompt Downloaded",
      description: "The prompt has been downloaded as a text file.",
    });
  };

  if (isLoading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="flex items-center justify-center py-8">
          <div className="text-white">Loading prompt...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <div className="flex items-center gap-2">
          <FileText className="w-6 h-6 text-blue-400" />
          <div>
            <CardTitle className="text-white">Full User Prompt Editor</CardTitle>
            <CardDescription className="text-gray-300">
              Edit the complete prompt template used for generating articles. This affects all users.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-white text-base font-medium">Complete Prompt Template</Label>
            <div className="flex gap-2">
              <Button
                onClick={downloadPrompt}
                variant="outline"
                size="sm"
                className="border-white/20 text-white hover:bg-white/10"
              >
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
              <Button
                onClick={resetToGenerated}
                variant="outline"
                size="sm"
                className="border-white/20 text-white hover:bg-white/10"
                disabled={!hasChanges}
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Reset
              </Button>
            </div>
          </div>
          
          <div className="relative">
            <Textarea
              value={fullPrompt}
              onChange={(e) => handlePromptChange(e.target.value)}
              className="min-h-[600px] bg-slate-900/50 border-white/20 text-white resize-none font-mono text-sm leading-relaxed"
              placeholder="Enter your complete prompt template here..."
            />
            <div className="absolute bottom-3 right-3 text-xs text-gray-400">
              {fullPrompt.length} characters
            </div>
          </div>
        </div>

        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
            <div className="space-y-2">
              <h4 className="text-blue-300 font-medium">Template Variables</h4>
              <p className="text-blue-200 text-sm">
                This prompt template supports dynamic variables that get replaced for each user:
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs text-blue-200 font-mono">
                <div>{'{{company}}'} - Company name</div>
                <div>{'{{language}}'} - Content language</div>
                <div>{'{{contentGoal}}'} - Content goal</div>
                <div>{'{{communicationStyle}}'} - Writing style</div>
                <div>{'{{brandPersonality}}'} - Brand personality</div>
                <div>{'{{customPrompt}}'} - User custom instructions</div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center pt-4 border-t border-white/10">
          <div className="flex items-center gap-2 text-sm">
            {hasChanges && (
              <div className="flex items-center gap-2 text-amber-400">
                <AlertCircle className="w-4 h-4" />
                <span>Unsaved changes</span>
              </div>
            )}
            {!hasChanges && originalPrompt && (
              <div className="flex items-center gap-2 text-green-400">
                <Check className="w-4 h-4" />
                <span>All changes saved</span>
              </div>
            )}
          </div>
          
          <Button
            onClick={savePrompt}
            disabled={isSaving || !hasChanges}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isSaving ? (
              <>
                <AlertCircle className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save Prompt
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default FullPromptEditor;