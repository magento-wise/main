/**
 * Centralized action utilities to eliminate duplicacy across the codebase
 */

import { showSuccessToast, showErrorToast } from './toastUtils';

/**
 * Generic save handler with toast feedback
 * @param saveFunction - Function to perform the save operation
 * @param successMessage - Success message to show
 * @param errorMessage - Error message to show
 * @returns Save handler function
 */
export const createSaveHandler = (
  saveFunction: () => Promise<void>,
  successMessage: string = 'Saved successfully',
  errorMessage: string = 'Failed to save'
) => {
  return async () => {
    try {
      await saveFunction();
      showSuccessToast('Success', successMessage);
    } catch (error) {
      showErrorToast('Error', errorMessage);
      console.error('Save error:', error);
    }
  };
};

/**
 * Generic publish handler with toast feedback
 * @param publishFunction - Function to perform the publish operation
 * @param successMessage - Success message to show
 * @param errorMessage - Error message to show
 * @returns Publish handler function
 */
export const createPublishHandler = (
  publishFunction: () => Promise<void>,
  successMessage: string = 'Published successfully',
  errorMessage: string = 'Failed to publish'
) => {
  return async () => {
    try {
      await publishFunction();
      showSuccessToast('Success', successMessage);
    } catch (error) {
      showErrorToast('Error', errorMessage);
      console.error('Publish error:', error);
    }
  };
};

/**
 * Generic remove/delete handler with confirmation
 * @param removeFunction - Function to perform the remove operation
 * @param itemName - Name of the item being removed (for confirmation)
 * @param successMessage - Success message to show
 * @param errorMessage - Error message to show
 * @returns Remove handler function
 */
export const createRemoveHandler = (
  removeFunction: () => Promise<void>,
  itemName: string = 'item',
  successMessage?: string,
  errorMessage: string = 'Failed to remove'
) => {
  return async () => {
    const confirmed = window.confirm(`Are you sure you want to remove this ${itemName}?`);
    if (!confirmed) return;

    try {
      await removeFunction();
      showSuccessToast('Success', successMessage || `${itemName} removed successfully`);
    } catch (error) {
      showErrorToast('Error', errorMessage);
      console.error('Remove error:', error);
    }
  };
};

/**
 * Generic refresh handler
 * @param refreshFunction - Function to perform the refresh operation
 * @param errorMessage - Error message to show
 * @returns Refresh handler function
 */
export const createRefreshHandler = (
  refreshFunction: () => Promise<void>,
  errorMessage: string = 'Failed to refresh'
) => {
  return async () => {
    try {
      await refreshFunction();
    } catch (error) {
      showErrorToast('Error', errorMessage);
      console.error('Refresh error:', error);
    }
  };
};

/**
 * Generic update handler with toast feedback
 * @param updateFunction - Function to perform the update operation
 * @param successMessage - Success message to show
 * @param errorMessage - Error message to show
 * @returns Update handler function
 */
export const createUpdateHandler = (
  updateFunction: () => Promise<void>,
  successMessage: string = 'Updated successfully',
  errorMessage: string = 'Failed to update'
) => {
  return async () => {
    try {
      await updateFunction();
      showSuccessToast('Success', successMessage);
    } catch (error) {
      showErrorToast('Error', errorMessage);
      console.error('Update error:', error);
    }
  };
};

/**
 * Generic approve handler with toast feedback
 * @param approveFunction - Function to perform the approve operation
 * @param successMessage - Success message to show
 * @param errorMessage - Error message to show
 * @returns Approve handler function
 */
export const createApproveHandler = (
  approveFunction: () => Promise<void>,
  successMessage: string = 'Approved successfully',
  errorMessage: string = 'Failed to approve'
) => {
  return async () => {
    try {
      await approveFunction();
      showSuccessToast('Success', successMessage);
    } catch (error) {
      showErrorToast('Error', errorMessage);
      console.error('Approve error:', error);
    }
  };
};

/**
 * Generic reject handler with confirmation
 * @param rejectFunction - Function to perform the reject operation
 * @param successMessage - Success message to show
 * @param errorMessage - Error message to show
 * @returns Reject handler function
 */
export const createRejectHandler = (
  rejectFunction: () => Promise<void>,
  successMessage: string = 'Rejected successfully',
  errorMessage: string = 'Failed to reject'
) => {
  return async () => {
    const confirmed = window.confirm('Are you sure you want to reject this item?');
    if (!confirmed) return;

    try {
      await rejectFunction();
      showSuccessToast('Success', successMessage);
    } catch (error) {
      showErrorToast('Error', errorMessage);
      console.error('Reject error:', error);
    }
  };
};

/**
 * Generic bulk action handler
 * @param actionFunction - Function to perform the bulk action
 * @param selectedItems - Array of selected item IDs
 * @param actionName - Name of the action (for messages)
 * @param successMessage - Success message to show
 * @param errorMessage - Error message to show
 * @returns Bulk action handler function
 */
export const createBulkActionHandler = (
  actionFunction: (itemIds: string[]) => Promise<void>,
  selectedItems: string[],
  actionName: string = 'action',
  successMessage?: string,
  errorMessage?: string
) => {
  return async () => {
    if (selectedItems.length === 0) {
      showErrorToast('Error', 'No items selected');
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to ${actionName} ${selectedItems.length} item(s)?`
    );
    if (!confirmed) return;

    try {
      await actionFunction(selectedItems);
      showSuccessToast(
        'Success', 
        successMessage || `${selectedItems.length} item(s) ${actionName}d successfully`
      );
    } catch (error) {
      showErrorToast('Error', errorMessage || `Failed to ${actionName} items`);
      console.error('Bulk action error:', error);
    }
  };
};

/**
 * Generic copy to clipboard handler
 * @param text - Text to copy
 * @param successMessage - Success message to show
 * @param errorMessage - Error message to show
 * @returns Copy handler function
 */
export const createCopyHandler = (
  text: string,
  successMessage: string = 'Copied to clipboard',
  errorMessage: string = 'Failed to copy'
) => {
  return async () => {
    try {
      await navigator.clipboard.writeText(text);
      showSuccessToast('Success', successMessage);
    } catch (error) {
      showErrorToast('Error', errorMessage);
      console.error('Copy error:', error);
    }
  };
};

/**
 * Generic download handler
 * @param downloadFunction - Function to perform the download
 * @param fileName - Name of the file to download
 * @param errorMessage - Error message to show
 * @returns Download handler function
 */
export const createDownloadHandler = (
  downloadFunction: () => Promise<void>,
  fileName: string = 'file',
  errorMessage: string = 'Failed to download'
) => {
  return async () => {
    try {
      await downloadFunction();
      showSuccessToast('Success', `${fileName} downloaded successfully`);
    } catch (error) {
      showErrorToast('Error', errorMessage);
      console.error('Download error:', error);
    }
  };
};

/**
 * Generic test handler
 * @param testFunction - Function to perform the test
 * @param testName - Name of the test
 * @param successMessage - Success message to show
 * @param errorMessage - Error message to show
 * @returns Test handler function
 */
export const createTestHandler = (
  testFunction: () => Promise<void>,
  testName: string = 'test',
  successMessage?: string,
  errorMessage?: string
) => {
  return async () => {
    try {
      await testFunction();
      showSuccessToast('Success', successMessage || `${testName} completed successfully`);
    } catch (error) {
      showErrorToast('Error', errorMessage || `${testName} failed`);
      console.error('Test error:', error);
    }
  };
};

/**
 * Generic sync handler
 * @param syncFunction - Function to perform the sync
 * @param syncName - Name of the sync operation
 * @param successMessage - Success message to show
 * @param errorMessage - Error message to show
 * @returns Sync handler function
 */
export const createSyncHandler = (
  syncFunction: () => Promise<void>,
  syncName: string = 'sync',
  successMessage?: string,
  errorMessage?: string
) => {
  return async () => {
    try {
      await syncFunction();
      showSuccessToast('Success', successMessage || `${syncName} completed successfully`);
    } catch (error) {
      showErrorToast('Error', errorMessage || `${syncName} failed`);
      console.error('Sync error:', error);
    }
  };
};

/**
 * Generic visit/link handler
 * @param url - URL to visit
 * @param errorMessage - Error message to show
 * @returns Visit handler function
 */
export const createVisitHandler = (
  url: string,
  errorMessage: string = 'Failed to open link'
) => {
  return () => {
    try {
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (error) {
      showErrorToast('Error', errorMessage);
      console.error('Visit error:', error);
    }
  };
};

/**
 * Generic toggle handler with feedback
 * @param toggleFunction - Function to perform the toggle
 * @param isEnabled - Current state
 * @param successMessage - Success message to show
 * @param errorMessage - Error message to show
 * @returns Toggle handler function
 */
export const createToggleHandler = (
  toggleFunction: () => Promise<void>,
  isEnabled: boolean,
  successMessage?: string,
  errorMessage?: string
) => {
  return async () => {
    try {
      await toggleFunction();
      const action = isEnabled ? 'disabled' : 'enabled';
      showSuccessToast('Success', successMessage || `Successfully ${action}`);
    } catch (error) {
      showErrorToast('Error', errorMessage || 'Failed to toggle');
      console.error('Toggle error:', error);
    }
  };
};

/**
 * Generic retry handler
 * @param retryFunction - Function to retry
 * @param retryName - Name of the retry operation
 * @param successMessage - Success message to show
 * @param errorMessage - Error message to show
 * @returns Retry handler function
 */
export const createRetryHandler = (
  retryFunction: () => Promise<void>,
  retryName: string = 'operation',
  successMessage?: string,
  errorMessage?: string
) => {
  return async () => {
    try {
      await retryFunction();
      showSuccessToast('Success', successMessage || `${retryName} retried successfully`);
    } catch (error) {
      showErrorToast('Error', errorMessage || `Failed to retry ${retryName}`);
      console.error('Retry error:', error);
    }
  };
};
