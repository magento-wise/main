import { supabase } from '@/integrations/supabase/client';

export const fetchLatestClaudePrompt = async (): Promise<string | null> => {
  try {
    const { data, error } = await supabase
      .from('owner_config')
      .select('global_settings')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      console.log('No Claude prompt found in owner config');
      return null;
    }

    const globalSettings = data.global_settings as any;
    const claudePrompt = globalSettings?.claude_enhancement_prompt?.content;
    
    return claudePrompt || null;
  } catch (error) {
    console.error('Error fetching Claude prompt:', error);
    return null;
  }
};

export const getAvailableApiKeys = async (userId: string) => {
  const { data, error } = await supabase
    .from('platform_api_keys')
    .select('provider, status')
    .eq('status', 'active');

  if (error) {
    console.error('Error fetching API keys:', error);
    return [];
  }

  return data?.map(key => ({ 
    api_provider: key.provider, 
    is_active: key.status === 'active' 
  })) || [];
};

export const hasClaudeApiKey = async (userId: string) => {
  const keys = await getAvailableApiKeys(userId);
  return keys.some(key => 
    key.api_provider.toLowerCase().includes('claude') || 
    key.api_provider.toLowerCase().includes('anthropic')
  );
};

export const hasOpenAIApiKey = async (userId: string) => {
  const keys = await getAvailableApiKeys(userId);
  return keys.some(key => 
    key.api_provider.toLowerCase().includes('openai')
  );
};