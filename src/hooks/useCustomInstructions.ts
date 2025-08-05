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
    if (!user) {
      console.log('❌ No user found for loading custom instructions');
      return;
    }

    console.log('🔄 Loading custom instructions for user:', user.id);

    try {
      setLoading(true);
      
      // Get customer_id for this user
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      console.log('👤 Customer lookup for loading:', { customer, customerError });

      if (!customer) {
        console.warn('No customer found for user');
        return;
      }

      // Get user's custom instructions
      const { data, error } = await supabase
        .from('user_prompt_overrides')
        .select('*')
        .eq('user_id', user.id)
        .eq('user_id', customer.user_id)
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
    if (!user) {
      console.error('❌ No user found for saving custom instructions');
      return;
    }

    console.log('🔥 SAVE FUNCTION CALLED with instructions:', {
      userId: user.id,
      instructionsLength: instructions.length,
      instructionsPreview: instructions.substring(0, 100) + '...'
    });

    try {
      setSaving(true);

      // Step 1: Get customer_id for this user
      console.log('📡 Step 1: Looking up customer for user:', user.id);
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      console.log('👤 Customer lookup result:', { customer, customerError });

      if (customerError) {
        console.error('❌ Customer lookup failed:', customerError);
        throw new Error(`Customer lookup failed: ${customerError.message}`);
      }

      if (!customer) {
        console.error('❌ No customer found for user:', user.id);
        throw new Error('No customer found for user');
      }

      console.log('✅ Customer found:', customer.id);

      // Step 2: Check if custom instructions already exist
      console.log('📡 Step 2: Checking for existing instructions');
      const { data: existing, error: existingError } = await supabase
        .from('user_prompt_overrides')
        .select('id, custom_prompt_content')
        .eq('user_id', user.id)
        .eq('user_id', customer.user_id)
        .eq('prompt_type', 'content_generation')
        .eq('is_active', true)
        .single();

      console.log('🔍 Existing instructions check:', { existing, existingError });

      if (existingError && existingError.code !== 'PGRST116') {
        console.error('❌ Error checking existing instructions:', existingError);
        throw new Error(`Error checking existing instructions: ${existingError.message}`);
      }

      if (existing) {
        console.log('✏️ Updating existing record with ID:', existing.id);
        console.log('📝 Current content:', existing.custom_prompt_content?.substring(0, 50) + '...');
        console.log('📝 New content:', instructions.substring(0, 50) + '...');
        
        // Update existing record
        const { error: updateError } = await supabase
          .from('user_prompt_overrides')
          .update({
            custom_prompt_content: instructions,
            updated_at: new Date().toISOString(),
            metadata: {
              source: 'awaiting_final_approval_card',
              updated_from: 'awaiting_final_approval_card',
              updated_at: new Date().toISOString()
            }
          })
          .eq('id', existing.id);

        console.log('✏️ Update result:', { updateError });
        if (updateError) {
          console.error('❌ Update failed:', updateError);
          throw updateError;
        }
        console.log('✅ Update successful');
      } else {
        console.log('➕ Creating new record');
        console.log('📝 Data to insert:', {
          user_id: user.id,
          user_id: customer.user_id,
          custom_prompt_content: instructions.substring(0, 50) + '...',
          prompt_name: 'Content Generation Instructions',
          prompt_type: 'content_generation',
          is_active: true
        });
        
        // Create new record
        const { error: insertError, data: insertData } = await supabase
          .from('user_prompt_overrides')
          .insert({
            user_id: user.id,
            user_id: customer.user_id,
            custom_prompt_content: instructions,
            prompt_name: 'Content Generation Instructions',
            prompt_type: 'content_generation',
            is_active: true,
            metadata: {
              source: 'awaiting_final_approval_card',
              updated_from: 'awaiting_final_approval_card',
              created_at: new Date().toISOString()
            }
          })
          .select();

        console.log('➕ Insert result:', { insertError, insertData });
        if (insertError) {
          console.error('❌ Insert failed:', insertError);
          throw insertError;
        }
        console.log('✅ Insert successful:', insertData);
      }

      console.log('🎉 Save operation completed successfully');

      // Step 3: Refresh the data from the database to ensure it was saved correctly
      console.log('🔄 Step 3: Refreshing data from database');
      await loadCustomInstructions();
      
      toast({
        title: "✅ Custom Instructions Updated",
        description: "Your content generation instructions have been saved successfully.",
      });

    } catch (error) {
      console.error('💥 Error saving custom instructions:', error);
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