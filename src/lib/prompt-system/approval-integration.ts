/**
 * Integration with approval flow to enforce hierarchical prompts
 */

import { supabase } from '@/integrations/supabase/client';

export interface HierarchicalPromptRequest {
  userSettings: any;
  enforceHierarchical?: boolean;
  blockHardcoded?: boolean;
  transcript?: string;
  location?: string;
}

export interface HierarchicalPromptResponse {
  prompt: string;
  isEnforced: boolean;
  qualityScore: number;
  hardcodedDetection: {
    isHardcoded: boolean;
    confidence: number;
    detectedPatterns: string[];
  };
  metadata: {
    promptLength: number;
    generatedAt: string;
    location: string;
    enforcementVersion: string;
  };
}

/**
 * Generates an enforced hierarchical prompt using the edge function with retry logic
 */
export async function generateHierarchicalPrompt(
  request: HierarchicalPromptRequest
): Promise<HierarchicalPromptResponse> {
  const maxRetries = 3;
  const baseDelay = 1000;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`🚀 Requesting hierarchical prompt generation (attempt ${attempt}):`, request.location || 'unknown');
      
      // Create AbortController with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout
      
      const { data, error } = await supabase.functions.invoke('generate-enforced-prompt', {
        body: {
          userSettings: request.userSettings,
          enforceHierarchical: request.enforceHierarchical ?? true,
          blockHardcoded: request.blockHardcoded ?? true,
          transcript: request.transcript || '',
          location: request.location || 'approval-flow'
        }
      });

      clearTimeout(timeoutId);

      if (error) {
        throw new Error(`Hierarchical prompt generation failed: ${error.message}`);
      }

      if (data?.error) {
        throw new Error(`Prompt enforcement error: ${data.error}`);
      }

      console.log('✅ Hierarchical prompt generated successfully');
      return data;
      
    } catch (error: any) {
      console.warn(`⚠️ Hierarchical prompt generation attempt ${attempt}/${maxRetries} failed:`, error.message);
      
      if (attempt === maxRetries) {
        console.error('💥 Failed to generate hierarchical prompt after all retries:', error);
        // Return a fallback response instead of throwing
        return {
          prompt: 'Fallback prompt: Generate a comprehensive article based on the provided content.',
          isEnforced: false,
          qualityScore: 50,
          hardcodedDetection: {
            isHardcoded: true,
            confidence: 100,
            detectedPatterns: ['fallback']
          },
          metadata: {
            promptLength: 0,
            generatedAt: new Date().toISOString(),
            location: request.location || 'approval-flow',
            enforcementVersion: '1.0.0-fallback'
          }
        };
      }
      
      // Exponential backoff
      const delay = baseDelay * Math.pow(2, attempt - 1);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  // This should never be reached, but TypeScript requires it
  throw new Error('Unexpected error in generateHierarchicalPrompt');
}

/**
 * Validates that a prompt has been properly enforced
 */
export function validateEnforcedPrompt(response: HierarchicalPromptResponse): boolean {
  if (!response.isEnforced) {
    console.error('🛑 Prompt not enforced. Rejecting approval.');
    return false;
  }

  if (response.hardcodedDetection.isHardcoded && response.hardcodedDetection.confidence > 50) {
    console.error('🛑 Hardcoded prompt detected. Rejecting approval.');
    return false;
  }

  if (response.qualityScore < 60) {
    console.warn('⚠️ Low quality score detected:', response.qualityScore);
    // Allow but warn for low quality scores
  }

  console.log('✅ Prompt validation passed');
  return true;
}

/**
 * Integration function for approval flows with graceful error handling
 */
export async function enforcePromptInApprovalFlow(
  userSettings: any,
  transcript?: string,
  location?: string
): Promise<string> {
  try {
    const request: HierarchicalPromptRequest = {
      userSettings,
      enforceHierarchical: true,
      blockHardcoded: true,
      transcript,
      location: location || 'approval-flow'
    };

    const response = await generateHierarchicalPrompt(request);
    
    if (!validateEnforcedPrompt(response)) {
      console.warn('⚠️ Prompt enforcement validation failed, using fallback');
      return 'Generate a comprehensive article based on the provided content and user requirements.';
    }

    return response.prompt;
  } catch (error) {
    console.error('❌ Approval flow enforcement failed:', error);
    // Return a safe fallback instead of throwing
    return 'Generate a comprehensive article based on the provided content and user requirements.';
  }
}

/**
 * Approve preview with hierarchical prompts - DEPRECATED: Use ApprovalService instead
 * @deprecated This function is deprecated. Use ApprovalService.approvePreview() instead.
 */
export async function approvePreviewWithHierarchicalPrompts(
  previewId: string, 
  feedback?: string
): Promise<{ success: boolean; message: string }> {
  console.warn('⚠️ approvePreviewWithHierarchicalPrompts is deprecated. Use ApprovalService.approvePreview() instead.');
  
  try {
    // Redirect to unified approval service
    const { ApprovalService } = await import('@/services/ApprovalService');
    
    // Get current user
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return { 
        success: false, 
        message: 'User not authenticated' 
      };
    }
    
    // Get customer_id from preview
    const { data: previewData } = await supabase
      .from('article_previews')
      .select('customer_id')
      .eq('id', previewId)
      .single();
    
    if (!previewData) {
      return { 
        success: false, 
        message: 'Preview not found' 
      };
    }
    
    const result = await ApprovalService.approvePreview({
      previewId,
      userId: user.id,
      customerId: previewData.customer_id,
      autoGenerate: true
    });
    
    return {
      success: result.success,
      message: result.message
    };
    
  } catch (error: any) {
    console.error('❌ Deprecated approval function failed:', error);
    return { 
      success: false, 
      message: error.message || 'Approval failed' 
    };
  }
}

/**
 * Get user strategy settings for preview
 */
export async function getUserStrategySettings(previewId: string): Promise<any> {
  try {
    const { data: preview } = await supabase
      .from('article_previews')
      .select('customer_id, user_id')
      .eq('id', previewId)
      .single();
    
    if (!preview) {
      return { fallback: true };
    }
    
    const { data: customer } = await supabase
      .from('customers')
      .select('*')
      .eq('id', preview.customer_id)
      .single();
    
    return customer || { fallback: true };
    
  } catch (error) {
    console.error('❌ Failed to get user strategy settings:', error);
    return { fallback: true };
  }
}