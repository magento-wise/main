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
 * Generates an enforced hierarchical prompt using the edge function
 */
export async function generateHierarchicalPrompt(
  request: HierarchicalPromptRequest
): Promise<HierarchicalPromptResponse> {
  try {
    console.log('🚀 Requesting hierarchical prompt generation:', request.location || 'unknown');
    
    const { data, error } = await supabase.functions.invoke('generate-enforced-prompt', {
      body: {
        userSettings: request.userSettings,
        enforceHierarchical: request.enforceHierarchical ?? true,
        blockHardcoded: request.blockHardcoded ?? true,
        transcript: request.transcript || '',
        location: request.location || 'approval-flow'
      }
    });

    if (error) {
      console.error('❌ Error generating hierarchical prompt:', error);
      throw new Error(`Hierarchical prompt generation failed: ${error.message}`);
    }

    if (data.error) {
      console.error('❌ Hierarchical prompt blocked:', data.error);
      throw new Error(`Prompt enforcement error: ${data.error}`);
    }

    console.log('✅ Hierarchical prompt generated successfully');
    return data;
    
  } catch (error) {
    console.error('💥 Failed to generate hierarchical prompt:', error);
    throw error;
  }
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
 * Integration function for approval flows
 */
export async function enforcePromptInApprovalFlow(
  userSettings: any,
  transcript?: string,
  location?: string
): Promise<string> {
  const request: HierarchicalPromptRequest = {
    userSettings,
    enforceHierarchical: true,
    blockHardcoded: true,
    transcript,
    location: location || 'approval-flow'
  };

  const response = await generateHierarchicalPrompt(request);
  
  if (!validateEnforcedPrompt(response)) {
    throw new Error('Prompt enforcement validation failed. Cannot proceed with approval.');
  }

  return response.prompt;
}