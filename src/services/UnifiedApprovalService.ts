/**
 * UNIFIED APPROVAL SERVICE
 * 
 * Single source of truth for all article preview approvals.
 * Prevents race conditions, duplicate processing, and inconsistent state.
 */

import { supabase } from '@/integrations/supabase/client';
import { enforcePromptInApprovalFlow } from '@/lib/prompt-system/approval-integration';

interface ApprovalResult {
  success: boolean;
  previewId: string;
  articleId?: string;
  message: string;
  error?: string;
}

interface ApprovalOptions {
  feedback?: string;
  skipPromptEnforcement?: boolean;
  source?: string; // For tracking where approval came from
}

/**
 * Unified Approval Service - Single approval path for all scenarios
 */
export class UnifiedApprovalService {
  // In-memory processing locks to prevent duplicate calls
  private static processingSet = new Set<string>();
  
  // Audit trail for monitoring
  private static auditLog: Array<{
    previewId: string;
    action: string;
    timestamp: Date;
    source?: string;
    success: boolean;
    error?: string;
  }> = [];

  /**
   * Main approval method - USE THIS FOR ALL APPROVALS
   */
  static async approvePreview(
    previewId: string, 
    options: ApprovalOptions = {}
  ): Promise<ApprovalResult> {
    const startTime = Date.now();
    const source = options.source || 'unknown';
    
    console.log(`🚀 [UnifiedApproval] Starting approval for ${previewId} from ${source}`);
    
    // PHASE 1: Prevent duplicate processing with in-memory lock
    if (this.processingSet.has(previewId)) {
      const message = `Preview ${previewId} is already being processed`;
      console.warn(`⚠️ [UnifiedApproval] ${message}`);
      
      this.addToAuditLog(previewId, 'duplicate_prevented', source, false, message);
      
      return {
        success: false,
        previewId,
        message,
        error: 'DUPLICATE_PROCESSING'
      };
    }

    // Acquire processing lock
    this.processingSet.add(previewId);
    
    try {
      // PHASE 2: Validate preview exists and is in correct state
      const { data: preview, error: previewError } = await supabase
        .from('article_previews')
        .select('id, status, customer_id, user_id, suggested_title, generation_article_id')
        .eq('id', previewId)
        .single();

      if (previewError || !preview) {
        throw new Error(`Preview not found: ${previewId}`);
      }

      if (preview.status !== 'pending') {
        const message = `Preview is not in pending status (current: ${preview.status})`;
        console.warn(`⚠️ [UnifiedApproval] ${message}`);
        
        // If already approved, return success with existing article
        if (preview.status === 'approved' && preview.generation_article_id) {
          this.addToAuditLog(previewId, 'already_approved', source, true);
          return {
            success: true,
            previewId,
            articleId: preview.generation_article_id,
            message: 'Preview was already approved'
          };
        }
        
        throw new Error(message);
      }

      // PHASE 3: Enforce hierarchical prompts (if not skipped)
      if (!options.skipPromptEnforcement) {
        try {
          console.log(`🔒 [UnifiedApproval] Enforcing hierarchical prompts for ${previewId}`);
          await enforcePromptInApprovalFlow(
            { customer_id: preview.customer_id },
            '',
            `approval-${source}`
          );
          console.log(`✅ [UnifiedApproval] Prompt enforcement passed for ${previewId}`);
        } catch (enforcementError: any) {
          console.error(`🛑 [UnifiedApproval] Prompt enforcement failed:`, enforcementError);
          throw new Error(`Prompt enforcement failed: ${enforcementError.message}`);
        }
      }

      // PHASE 4: Atomic database operation
      console.log(`💾 [UnifiedApproval] Executing atomic approval for ${previewId}`);
      
      const { data: result, error: approvalError } = await supabase.rpc(
        'approve_preview_standalone', 
        { p_preview_id: previewId }
      );

      if (approvalError) {
        throw new Error(`Database approval failed: ${approvalError.message}`);
      }

      if (!result?.success) {
        throw new Error(`Approval function returned failure: ${result?.message || 'Unknown error'}`);
      }

      const processingTime = Date.now() - startTime;
      console.log(`✅ [UnifiedApproval] Successfully approved ${previewId} in ${processingTime}ms`);
      
      this.addToAuditLog(previewId, 'approved', source, true);

      return {
        success: true,
        previewId,
        articleId: result.article_id,
        message: `Preview approved successfully in ${processingTime}ms`
      };

    } catch (error: any) {
      const processingTime = Date.now() - startTime;
      const errorMessage = error.message || 'Unknown approval error';
      
      console.error(`❌ [UnifiedApproval] Failed to approve ${previewId} after ${processingTime}ms:`, error);
      
      this.addToAuditLog(previewId, 'failed', source, false, errorMessage);

      return {
        success: false,
        previewId,
        message: `Approval failed: ${errorMessage}`,
        error: errorMessage
      };

    } finally {
      // PHASE 5: Always release processing lock
      this.processingSet.delete(previewId);
      console.log(`🔓 [UnifiedApproval] Released processing lock for ${previewId}`);
    }
  }

  /**
   * Batch approval with individual error handling
   */
  static async approveBatch(
    previewIds: string[], 
    options: ApprovalOptions = {}
  ): Promise<ApprovalResult[]> {
    console.log(`🚀 [UnifiedApproval] Starting batch approval for ${previewIds.length} previews`);
    
    const results = await Promise.allSettled(
      previewIds.map(id => this.approvePreview(id, { 
        ...options, 
        source: `batch-${options.source || 'unknown'}` 
      }))
    );

    return results.map((result, index) => {
      if (result.status === 'fulfilled') {
        return result.value;
      } else {
        return {
          success: false,
          previewId: previewIds[index],
          message: `Batch approval failed: ${result.reason}`,
          error: result.reason
        };
      }
    });
  }

  /**
   * Check if preview is currently being processed
   */
  static isProcessing(previewId: string): boolean {
    return this.processingSet.has(previewId);
  }

  /**
   * Get currently processing previews
   */
  static getCurrentlyProcessing(): string[] {
    return Array.from(this.processingSet);
  }

  /**
   * Get approval statistics
   */
  static getStatistics() {
    const total = this.auditLog.length;
    const successful = this.auditLog.filter(log => log.success).length;
    const failed = this.auditLog.filter(log => !log.success).length;
    const duplicatesPrevented = this.auditLog.filter(log => log.action === 'duplicate_prevented').length;
    
    return {
      total,
      successful,
      failed,
      duplicatesPrevented,
      successRate: total > 0 ? (successful / total) * 100 : 0,
      currentlyProcessing: this.processingSet.size
    };
  }

  /**
   * Get recent audit log entries
   */
  static getAuditLog(limit: number = 50) {
    return this.auditLog
      .slice(-limit)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  /**
   * Clear audit log (for testing/cleanup)
   */
  static clearAuditLog() {
    this.auditLog.length = 0;
  }

  /**
   * Force release processing lock (emergency use only)
   */
  static forceReleaseLock(previewId: string) {
    const wasLocked = this.processingSet.has(previewId);
    this.processingSet.delete(previewId);
    
    if (wasLocked) {
      console.warn(`🚨 [UnifiedApproval] Force released lock for ${previewId}`);
      this.addToAuditLog(previewId, 'force_unlock', 'system', true);
    }
    
    return wasLocked;
  }

  /**
   * Add entry to audit log
   */
  private static addToAuditLog(
    previewId: string, 
    action: string, 
    source: string, 
    success: boolean, 
    error?: string
  ) {
    this.auditLog.push({
      previewId,
      action,
      timestamp: new Date(),
      source,
      success,
      error
    });

    // Keep only last 1000 entries to prevent memory issues
    if (this.auditLog.length > 1000) {
      this.auditLog.splice(0, this.auditLog.length - 1000);
    }
  }
}

// Export convenience functions for backward compatibility
export const approvePreview = (previewId: string, options?: ApprovalOptions) => 
  UnifiedApprovalService.approvePreview(previewId, options);

export const approveBatch = (previewIds: string[], options?: ApprovalOptions) => 
  UnifiedApprovalService.approveBatch(previewIds, options);

export const isProcessing = (previewId: string) => 
  UnifiedApprovalService.isProcessing(previewId);

export const getApprovalStatistics = () => 
  UnifiedApprovalService.getStatistics();