import { supabase } from "@/integrations/supabase/client";

interface FixResult {
  success: boolean;
  summary?: {
    totalProcessed: number;
    recovered: number;
    stillFailed: number;
    successRate: string;
  };
  results?: Array<{
    keyId: string;
    action: string;
    testResult?: string;
    error?: string;
  }>;
  message?: string;
  error?: string;
}

export async function fixYouTubeApiTestFailures(): Promise<FixResult> {
  try {
    console.log('🔧 Starting YouTube API test failures fix...');
    
    const { data, error } = await supabase.functions.invoke('fix-youtube-api-test-failures', {
      body: {}
    });

    if (error) {
      console.error('❌ Edge function error:', error);
      throw new Error(`Edge function failed: ${error.message}`);
    }

    console.log('✅ Fix completed:', data);
    return data;
  } catch (error) {
    console.error('❌ Fix YouTube API test failures error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    };
  }
}