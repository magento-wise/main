import { supabase } from '@/integrations/supabase/client';

export async function resetFailedYouTubeKeys() {
  try {
    console.log('🔄 Calling reset-failed-youtube-keys function...');
    
    const { data, error } = await supabase.functions.invoke('reset-failed-youtube-keys', {
      body: {}
    });

    if (error) {
      throw error;
    }

    console.log('✅ Reset function completed:', data);
    return data;
  } catch (error) {
    console.error('❌ Error calling reset function:', error);
    throw error;
  }
}