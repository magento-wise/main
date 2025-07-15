import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

export interface CustomInstructions {
  id: string;
  custom_prompt_content: string;
  prompt_name: string;
  prompt_type: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const useCustomInstructions = () => {
  const [customInstructions, setCustomInstructions] = useState<string>('');
  const [originalInstructions, setOriginalInstructions] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  // Fetch custom instructions
  const loadCustomInstructions = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Get customer ID first
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (customerError) throw customerError;

      // Get custom instructions
      const { data, error } = await supabase
        .from('user_prompt_overrides')
        .select('custom_prompt_content, updated_at')
        .eq('user_id', user.id)
        .eq('customer_id', customer.id)
        .eq('prompt_type', 'content_generation')
        .eq('is_active', true)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        setCustomInstructions(data.custom_prompt_content || '');
        setOriginalInstructions(data.custom_prompt_content || '');
        setLastUpdated(data.updated_at);
      }
    } catch (error) {
      console.error('Error loading custom instructions:', error);
      toast({
        title: "Load Failed",
        description: "Failed to load your custom instructions. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Save custom instructions
  const saveCustomInstructions = async (instructions: string): Promise<void> => {
    if (!user) return;

    setSaving(true);
    try {
      // Get customer ID first
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (customerError) throw customerError;

      const promptData = {
        user_id: user.id,
        customer_id: customer.id,
        prompt_type: 'content_generation',
        prompt_name: 'Custom Content Generation Instructions',
        custom_prompt_content: instructions,
        is_active: true,
        metadata: {
          source: 'strategy_page',
          updated_from: 'custom_instructions_block'
        }
      };

      // First, try to update existing record
      const { error: updateError } = await supabase
        .from('user_prompt_overrides')
        .update({
          custom_prompt_content: instructions,
          is_active: true,
          metadata: {
            source: 'strategy_page',
            updated_from: 'custom_instructions_block'
          }
        })
        .eq('user_id', user.id)
        .eq('customer_id', customer.id)
        .eq('prompt_type', 'content_generation');

      // If no rows were updated, insert a new record
      if (updateError) {
        const { error: insertError } = await supabase
          .from('user_prompt_overrides')
          .insert(promptData);
        
        if (insertError) throw insertError;
      }

      setCustomInstructions(instructions);
      setOriginalInstructions(instructions);
      setLastUpdated(new Date().toISOString());
      
      toast({
        title: "Instructions Saved",
        description: "Your custom AI instructions have been updated and will affect all future content generation.",
      });
    } catch (error) {
      console.error('Error saving custom instructions:', error);
      toast({
        title: "Save Failed",
        description: "Failed to save your custom instructions. Please try again.",
        variant: "destructive",
      });
      throw error;
    } finally {
      setSaving(false);
    }
  };

  // Refresh instructions
  const refreshInstructions = () => {
    loadCustomInstructions();
  };

  useEffect(() => {
    if (user) {
      loadCustomInstructions();
    }
  }, [user]);

  return {
    customInstructions,
    setCustomInstructions,
    originalInstructions,
    loading,
    saving,
    lastUpdated,
    saveCustomInstructions,
    refreshInstructions,
    hasChanges: customInstructions !== originalInstructions,
  };
};