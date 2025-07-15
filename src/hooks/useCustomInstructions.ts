import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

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
  const { user } = useAuth();
  const [customInstructions, setCustomInstructions] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Load user's custom instructions on mount
  useEffect(() => {
    if (user) {
      loadCustomInstructions();
    }
  }, [user]);

  const loadCustomInstructions = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      // Get customer_id for this user
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!customer) {
        console.warn('No customer found for user');
        return;
      }

      // Get user's custom instructions
      const { data, error } = await supabase
        .from('user_prompt_overrides')
        .select('*')
        .eq('user_id', user.id)
        .eq('customer_id', customer.id)
        .eq('prompt_type', 'content_generation')
        .eq('is_active', true)
        .order('updated_at', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error loading custom instructions:', error);
        return;
      }

      if (data) {
        setCustomInstructions(data.custom_prompt_content || '');
      }
    } catch (error) {
      console.error('Error loading custom instructions:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveCustomInstructions = async (instructions: string) => {
    if (!user) return;

    try {
      setSaving(true);

      // Get customer_id for this user
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!customer) {
        throw new Error('No customer found for user');
      }

      // Check if custom instructions already exist
      const { data: existing } = await supabase
        .from('user_prompt_overrides')
        .select('id')
        .eq('user_id', user.id)
        .eq('customer_id', customer.id)
        .eq('prompt_type', 'content_generation')
        .eq('is_active', true)
        .single();

      if (existing) {
        // Update existing record
        const { error } = await supabase
          .from('user_prompt_overrides')
          .update({
            custom_prompt_content: instructions,
            updated_at: new Date().toISOString(),
            metadata: {
              source: 'awaiting_final_approval_card',
              updated_from: 'awaiting_final_approval_card'
            }
          })
          .eq('id', existing.id);

        if (error) throw error;
      } else {
        // Create new record
        const { error } = await supabase
          .from('user_prompt_overrides')
          .insert({
            user_id: user.id,
            customer_id: customer.id,
            custom_prompt_content: instructions,
            prompt_name: 'Content Generation Instructions',
            prompt_type: 'content_generation',
            is_active: true,
            metadata: {
              source: 'awaiting_final_approval_card',
              updated_from: 'awaiting_final_approval_card'
            }
          });

        if (error) throw error;
      }

      // Refresh the data from the database to ensure it was saved correctly
      await loadCustomInstructions();
      
      toast({
        title: "✅ Custom Instructions Updated",
        description: "Your content generation instructions have been saved successfully.",
      });

    } catch (error) {
      console.error('Error saving custom instructions:', error);
      toast({
        title: "Error",
        description: `Failed to save custom instructions: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  return {
    customInstructions,
    loading,
    saving,
    saveCustomInstructions,
    refreshInstructions: loadCustomInstructions
  };
};