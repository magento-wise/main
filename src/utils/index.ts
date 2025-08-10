/**
 * Centralized utilities index - exports all utility functions to eliminate duplicacy
 */

// Toast utilities
export * from './toastUtils';

// Formatting utilities
export * from './formatUtils';

// Status utilities
export * from './statusUtils';

// Validation utilities
export * from './validationUtils';

// Input handling utilities
export * from './inputUtils';

// Action utilities
export * from './actionUtils';

// Re-export commonly used utilities for convenience
export {
  // Toast functions
  showSuccessToast,
  showErrorToast,
  showCopyableError,
  
  // Format functions
  formatDate,
  formatDateTime,
  formatNumber,
  formatTimeAgo,
  formatDuration,
  formatFileSize,
  formatPercentage,
  
  // Status functions
  getStatusColor,
  getStatusIcon,
  getStatusBadge,
  getStatusBadgeVariant,
  getHealthColor,
  getHealthIcon,
  getHealthBadge,
  getHealthBadgeVariant,
  getSeverityIcon,
  getErrorIcon,
  getEngagementColor,
  getUrgencyColor,
  getProgressColor,
  getUsageColor,
  getActivityScore,
  getEngagementScore,
  getQualityScore,
  getPriorityBadge,
  
  // Validation functions
  validateOpenAIApiKey,
  validateClaudeApiKey,
  validateGoogleApiKey,
  validateYouTubeApiKey,
  validateChannelId,
  validateEmail,
  validateWordPressConnection,
  validateFormField,
  maskApiKey,
  isValidUUID,
  validateHierarchicalPrompt,
  
  // Input handling functions
  createInputHandler,
  createInputChangeHandler,
  createWpInputHandler,
  createAdvancedSettingHandler,
  createFieldChangeHandler,
  createArrayFieldHandler,
  createAddArrayItemHandler,
  createRemoveArrayItemHandler,
  createTabChangeHandler,
  createToggleHandler,
  createSectionToggleHandler,
  createSelectionToggleHandler,
  createSelectAllHandler,
  createClearSelectionHandler,
  useFormHandlers,
  
  // Action functions
  createSaveHandler,
  createPublishHandler,
  createRemoveHandler,
  createRefreshHandler,
  createUpdateHandler,
  createApproveHandler,
  createRejectHandler,
  createBulkActionHandler,
  createCopyHandler,
  createDownloadHandler,
  createTestHandler,
  createSyncHandler,
  createVisitHandler,
  createToggleHandler as createActionToggleHandler,
  createRetryHandler,
} from './actionUtils';
