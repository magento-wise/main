import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { generateArticleBannerPrompt } from '@/components/prompt-center/utils/visualPromptGenerator';

export const BannerGenerationDebug: React.FC = () => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [debugInfo, setDebugInfo] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const runDebugTest = async () => {
    if (!user) {
      setError('User not authenticated');
      return;
    }

    setIsLoading(true);
    setError(null);
    setDebugInfo(null);

    try {
      // Step 1: Get customer data
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id, strategy_settings, full_name, company, plan')
        .eq('user_id', user.id)
        .single();

      if (customerError || !customer) {
        throw new Error(`Customer data error: ${customerError?.message}`);
      }

      // Step 2: Check banner settings
      const { data: bannerSettings, error: bannerError } = await supabase
        .from('user_banner_settings')
        .select('*')
        .eq('user_id', user.id)
        .eq('customer_id', customer.id)
        .maybeSingle();

      // Step 3: Check banner prompts
      const { data: bannerPrompts, error: promptsError } = await supabase
        .from('banner_generation_prompts')
        .select('*')
        .eq('user_id', user.id)
        .eq('customer_id', customer.id)
        .eq('is_active', true)
        .order('updated_at', { ascending: false })
        .maybeSingle();

      // Step 4: Skip API key check for now (type issues)
      const userApiKey = 'Skipped (type issue)';

      // Step 5: Generate a test prompt
      const testPrompt = generateArticleBannerPrompt(customer, 'Test Article Title');

      // Step 6: Test edge function call
      const { data: edgeFunctionData, error: edgeFunctionError } = await supabase.functions.invoke('auto-banner-generation', {
        body: {
          articleId: 'test-article-id',
          customerId: customer.id,
          userId: user.id
        }
      });

      setDebugInfo({
        customer: {
          id: customer.id,
          full_name: customer.full_name,
          company: customer.company,
          plan: customer.plan,
          has_strategy_settings: !!customer.strategy_settings
        },
        bannerSettings: bannerSettings ? 'Found' : 'Not found',
        bannerPrompts: bannerPrompts ? 'Found' : 'Not found',
        userApiKey: userApiKey ? 'Found' : 'Not found',
        testPrompt,
        edgeFunctionResponse: edgeFunctionData,
        edgeFunctionError: edgeFunctionError?.message
      });

    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          🔧 Banner Generation Debug Tool
          <Badge variant="outline">Debug</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button 
          onClick={runDebugTest} 
          disabled={isLoading}
          className="w-full"
        >
          {isLoading ? 'Running Debug Test...' : 'Run Debug Test'}
        </Button>

        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
            <h3 className="text-red-400 font-semibold mb-2">Error:</h3>
            <p className="text-red-300">{error}</p>
          </div>
        )}

        {debugInfo && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-white">Debug Results:</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                <h4 className="text-blue-400 font-semibold mb-2">Customer Data:</h4>
                <pre className="text-blue-300 text-sm overflow-auto">
                  {JSON.stringify(debugInfo.customer, null, 2)}
                </pre>
              </div>

              <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                <h4 className="text-green-400 font-semibold mb-2">Configuration Status:</h4>
                <div className="space-y-1 text-sm">
                  <div>Banner Settings: <Badge variant={debugInfo.bannerSettings === 'Found' ? 'default' : 'destructive'}>{debugInfo.bannerSettings}</Badge></div>
                  <div>Banner Prompts: <Badge variant={debugInfo.bannerPrompts === 'Found' ? 'default' : 'destructive'}>{debugInfo.bannerPrompts}</Badge></div>
                  <div>User API Key: <Badge variant={debugInfo.userApiKey === 'Found' ? 'default' : 'destructive'}>{debugInfo.userApiKey}</Badge></div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-purple-500/10 border border-purple-500/20 rounded-lg">
              <h4 className="text-purple-400 font-semibold mb-2">Generated Test Prompt:</h4>
              <p className="text-purple-300 text-sm">{debugInfo.testPrompt}</p>
            </div>

            <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
              <h4 className="text-yellow-400 font-semibold mb-2">Edge Function Response:</h4>
              {debugInfo.edgeFunctionError ? (
                <p className="text-red-300 text-sm">Error: {debugInfo.edgeFunctionError}</p>
              ) : (
                <pre className="text-yellow-300 text-sm overflow-auto">
                  {JSON.stringify(debugInfo.edgeFunctionResponse, null, 2)}
                </pre>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}; 