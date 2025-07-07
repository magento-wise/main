import { supabase } from '@/integrations/supabase/client';

/**
 * Fetches the latest Claude Enhancement Prompt from the database
 * @returns Promise with the current prompt or null if not found
 */
export const fetchLatestClaudePrompt = async (): Promise<string | null> => {
  try {
    const { data: ownerConfigArray, error } = await supabase
      .from('owner_config')
      .select('global_settings')
      .order('created_at', { ascending: false })
      .limit(1);

    const ownerConfig = ownerConfigArray?.[0];

    if (error) {
      console.error('Error fetching owner config:', error);
      return null;
    }

    if (!ownerConfig?.global_settings) {
      return null;
    }

    const globalSettings = ownerConfig.global_settings as Record<string, any>;
    return globalSettings?.claude_enhancement_prompt || null;
  } catch (error) {
    console.error('Error in fetchLatestClaudePrompt:', error);
    return null;
  }
};

/**
 * Checks if the Claude Enhancement Prompt is available and up to date
 * @returns Promise with boolean indicating if prompt is available
 */
export const isClaudePromptAvailable = async (): Promise<boolean> => {
  const prompt = await fetchLatestClaudePrompt();
  return !!(prompt && prompt.trim().length > 0);
};