/**
 * Approval Integration for Hierarchical Prompt System
 * Handles the integration between article approval and hierarchical prompt generation
 */

import { supabase } from '@/integrations/supabase/client';
import { enforceHierarchicalPrompt } from './enforcer';
import { monitorPromptUsage } from './monitor';

export interface ApprovalIntegrationResult {
  success: boolean;
  articleId?: string;
  error?: string;
  promptMetadata?: {
    qualityScore: number;
    isEnforced: boolean;
    enforcedAt: string;
  };
}

/**
 * Approve preview using hierarchical prompt system
 */
export async function approvePreviewWithHierarchicalPrompts(
  previewId: string,
  feedback?: string
): Promise<ApprovalIntegrationResult> {
  try {
    console.log('🛡️ Starting hierarchical prompt approval for preview:', previewId);

    // Monitor this approval attempt
    monitorPromptUsage(
      'APPROVAL_PROCESS_INITIATED',
      'approval-integration.ts:approvePreviewWithHierarchicalPrompts',
      { previewId, feedback }
    );

    // Call the standalone approval function which enforces hierarchical prompts
    const { data, error } = await supabase.functions.invoke('approve-preview-standalone', {
      body: {
        previewId,
        feedback
      }
    });

    if (error) {
      console.error('❌ Approval failed:', error);
      
      // Monitor the failure
      monitorPromptUsage(
        'APPROVAL_FAILED',
        'approval-integration.ts:approvePreviewWithHierarchicalPrompts',
        { previewId, error: error.message }
      );

      return {
        success: false,
        error: error.message || 'Approval failed'
      };
    }

    if (!data?.success) {
      console.error('❌ Approval returned unsuccessful result:', data);
      
      return {
        success: false,
        error: data?.error || 'Approval process failed'
      };
    }

    console.log('✅ Hierarchical prompt approval successful:', data);

    // Monitor successful approval
    monitorPromptUsage(
      'APPROVAL_SUCCESS_HIERARCHICAL',
      'approval-integration.ts:approvePreviewWithHierarchicalPrompts',
      { previewId, articleId: data.articleId }
    );

    return {
      success: true,
      articleId: data.articleId,
      promptMetadata: {
        qualityScore: data.qualityScore || 95,
        isEnforced: true,
        enforcedAt: new Date().toISOString()
      }
    };

  } catch (error: any) {
    console.error('❌ Approval integration error:', error);
    
    // Monitor the error
    monitorPromptUsage(
      'APPROVAL_ERROR',
      'approval-integration.ts:approvePreviewWithHierarchicalPrompts',
      { previewId, error: error.message }
    );

    return {
      success: false,
      error: error.message || 'Approval integration failed'
    };
  }
}

/**
 * Get user's strategy settings for hierarchical prompt generation
 */
export async function getUserStrategySettings(userId: string): Promise<any> {
  try {
    const { data: customer, error } = await supabase
      .from('customers')
      .select('strategy_settings, brand_settings')
      .eq('user_id', userId)
      .single();

    if (error) {
      console.warn('⚠️ Could not fetch customer settings:', error);
      return getDefaultStrategySettings();
    }

    return {
      ...getDefaultStrategySettings(),
      ...customer.strategy_settings,
      ...customer.brand_settings
    };
  } catch (error) {
    console.warn('⚠️ Error fetching user strategy settings:', error);
    return getDefaultStrategySettings();
  }
}

/**
 * Get default strategy settings for hierarchical prompts
 */
function getDefaultStrategySettings(): any {
  return {
    contentGoal: 'brandBuilding',
    messageStyle: ['professional'],
    communicationStyle: 'professional',
    contentDepth: 'stepByStep',
    contentLength: 'medium',
    language: 'English',
    campaignStrategy: 'standalone',
    speakerAttribution: false,
    customInstructions: '',
    includeMetrics: true,
    audienceProfile: {},
    visualDesign: {},
    enableLLMO: false,
    customPrompt: ''
  };
}

/**
 * Validate that a prompt was generated using hierarchical system
 */
export function validateHierarchicalPrompt(prompt: string): {
  isValid: boolean;
  reason?: string;
  qualityScore?: number;
} {
  // Check for enforcement markers
  const hasEnforcementMarker = prompt.includes('HIERARCHICAL_PROMPT_SYSTEM: ENFORCED');
  const hasUserStrategyMarker = prompt.includes('USER_STRATEGY_APPLIED: TRUE');
  const hasQualityScore = prompt.includes('QUALITY_SCORE:');

  if (!hasEnforcementMarker) {
    return {
      isValid: false,
      reason: 'Missing hierarchical prompt system enforcement marker'
    };
  }

  if (!hasUserStrategyMarker) {
    return {
      isValid: false,
      reason: 'Missing user strategy application marker'
    };
  }

  if (!hasQualityScore) {
    return {
      isValid: false,
      reason: 'Missing quality score marker'
    };
  }

  // Extract quality score
  const qualityScoreMatch = prompt.match(/QUALITY_SCORE:\s*(\d+)/);
  const qualityScore = qualityScoreMatch ? parseInt(qualityScoreMatch[1]) : 0;

  return {
    isValid: true,
    qualityScore
  };
}

/**
 * Legacy approval function wrapper for backward compatibility
 */
export async function legacyApprovalWrapper(
  previewId: string,
  status: 'approved' | 'rejected',
  feedback?: string
): Promise<void> {
  if (status === 'approved') {
    // Use hierarchical prompt system for approvals
    const result = await approvePreviewWithHierarchicalPrompts(previewId, feedback);
    
    if (!result.success) {
      throw new Error(result.error || 'Hierarchical approval failed');
    }
  } else {
    // For rejections, use simple status update
    const { error } = await supabase
      .from('article_previews')
      .update({
        status: 'rejected',
        client_feedback: feedback,
        updated_at: new Date().toISOString()
      })
      .eq('id', previewId);

    if (error) {
      throw error;
    }
  }
}

/**
 * Check if hierarchical prompt system is available
 */
export async function checkHierarchicalPromptSystemHealth(): Promise<{
  isHealthy: boolean;
  message: string;
  lastCheck: string;
}> {
  try {
    // Test the hierarchical prompt generation function
    const { data, error } = await supabase.functions.invoke('generate-hierarchical-prompt', {
      body: {
        userSettings: getDefaultStrategySettings(),
        transcript: 'Test transcript for health check',
        previewData: {
          title: 'Test Title',
          summary: 'Test Summary',
          strategicValue: 'Test Value'
        },
        enforceHierarchical: true,
        blockHardcoded: true
      }
    });

    if (error || !data?.success) {
      return {
        isHealthy: false,
        message: `Hierarchical prompt system is not responding: ${error?.message || 'Unknown error'}`,
        lastCheck: new Date().toISOString()
      };
    }

    if (!data.isEnforced) {
      return {
        isHealthy: false,
        message: 'Hierarchical prompt system is not enforcing prompts properly',
        lastCheck: new Date().toISOString()
      };
    }

    return {
      isHealthy: true,
      message: 'Hierarchical prompt system is healthy and enforcing prompts',
      lastCheck: new Date().toISOString()
    };

  } catch (error: any) {
    return {
      isHealthy: false,
      message: `Health check failed: ${error.message}`,
      lastCheck: new Date().toISOString()
    };
  }
}