import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface FunctionTestResult {
  functionName: string;
  status: 'success' | 'failed' | 'skipped';
  responseTime: number;
  error?: string;
  details?: any;
}

interface PipelineTestResult {
  timestamp: string;
  overallStatus: 'healthy' | 'degraded' | 'failed';
  totalFunctions: number;
  successfulFunctions: number;
  failedFunctions: number;
  skippedFunctions: number;
  results: FunctionTestResult[];
  summary: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('🧪 Starting Pipeline Function Tests');
    
    const { testSpecificFunction, includeSlowTests = false } = await req.json();

    // Initialize Supabase client
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const startTime = Date.now();
    const results: FunctionTestResult[] = [];

    // Define all pipeline functions to test
    const pipelineFunctions = [
      {
        name: 'generate-hierarchical-prompt',
        testData: {
          userSettings: {
            contentGoal: 'brandBuilding',
            communicationStyle: 'professional',
            contentDepth: 'stepByStep',
            contentLength: 'medium',
            language: 'English'
          },
          transcript: 'Test transcript for pipeline function testing',
          previewData: {
            title: 'Test Article Title',
            summary: 'Test article summary for pipeline testing',
            strategicValue: 'Test strategic value',
            videoTitle: 'Test Video Title',
            channelName: 'Test Channel'
          },
          enforceHierarchical: true,
          blockHardcoded: true
        }
      },
      {
        name: 'generate-articles',
        testData: {
          prompt: 'Create a test article about pipeline function testing',
          maxTokens: 100,
          temperature: 0.7,
          language: 'English',
          isPreview: false,
          isFullArticle: true,
          model: 'gpt'
        }
      },
      {
        name: 'approve-preview-standalone',
        testData: {
          previewId: 'test-preview-id',
          feedback: 'Test approval feedback'
        }
      },
      {
        name: 'generate-article-banner',
        testData: {
          articleId: 'test-article-id',
          userId: 'test-user-id',
          articleData: {
            title: 'Test Article Title',
            content: 'Test article content for banner generation',
            excerpt: 'Test excerpt',
            category: 'general'
          }
        }
      },
      {
        name: 'article-enhancement-service',
        testData: {
          articleId: 'test-article-id',
          enhancementType: 'seo',
          content: 'Test content for enhancement'
        }
      }
    ];

    // Test each function
    for (const func of pipelineFunctions) {
      if (testSpecificFunction && func.name !== testSpecificFunction) {
        results.push({
          functionName: func.name,
          status: 'skipped',
          responseTime: 0,
          details: 'Skipped due to specific function test'
        });
        continue;
      }

      const functionStartTime = Date.now();
      
      try {
        console.log(`🧪 Testing function: ${func.name}`);
        
        const { data, error } = await supabase.functions.invoke(func.name, {
          body: func.testData
        });

        const responseTime = Date.now() - functionStartTime;

        if (error) {
          console.error(`❌ Function ${func.name} failed:`, error);
          results.push({
            functionName: func.name,
            status: 'failed',
            responseTime,
            error: error.message,
            details: error
          });
        } else {
          console.log(`✅ Function ${func.name} succeeded`);
          results.push({
            functionName: func.name,
            status: 'success',
            responseTime,
            details: data
          });
        }
      } catch (error: any) {
        const responseTime = Date.now() - functionStartTime;
        console.error(`❌ Function ${func.name} threw exception:`, error);
        results.push({
          functionName: func.name,
          status: 'failed',
          responseTime,
          error: error.message,
          details: error
        });
      }
    }

    // Calculate overall status
    const successfulFunctions = results.filter(r => r.status === 'success').length;
    const failedFunctions = results.filter(r => r.status === 'failed').length;
    const skippedFunctions = results.filter(r => r.status === 'skipped').length;
    const totalFunctions = results.length;

    let overallStatus: 'healthy' | 'degraded' | 'failed';
    if (failedFunctions === 0) {
      overallStatus = 'healthy';
    } else if (failedFunctions < totalFunctions / 2) {
      overallStatus = 'degraded';
    } else {
      overallStatus = 'failed';
    }

    const totalTime = Date.now() - startTime;

    const testResult: PipelineTestResult = {
      timestamp: new Date().toISOString(),
      overallStatus,
      totalFunctions,
      successfulFunctions,
      failedFunctions,
      skippedFunctions,
      results,
      summary: `Pipeline test completed in ${totalTime}ms. ${successfulFunctions} functions succeeded, ${failedFunctions} failed, ${skippedFunctions} skipped.`
    };

    // Store test results in database for historical tracking
    try {
      await supabase
        .from('pipeline_test_results')
        .insert({
          test_result: testResult,
          overall_status: overallStatus,
          successful_count: successfulFunctions,
          failed_count: failedFunctions,
          total_time_ms: totalTime,
          created_at: new Date().toISOString()
        });
    } catch (dbError) {
      console.error('Failed to store test results in database:', dbError);
      // Don't fail the test if database storage fails
    }

    console.log(`📊 Pipeline test completed: ${overallStatus}`);
    console.log(`✅ ${successfulFunctions} functions succeeded`);
    console.log(`❌ ${failedFunctions} functions failed`);
    console.log(`⏭️ ${skippedFunctions} functions skipped`);

    return new Response(JSON.stringify({
      success: true,
      result: testResult
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('❌ Pipeline function test failed:', error);
    
    return new Response(JSON.stringify({
      success: false,
      error: error.message,
      details: error.stack
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
}); 