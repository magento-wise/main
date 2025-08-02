// Temporarily disabled - requires database schema updates
export const useYouTubeApiKeyOperations = () => {
  return {
    isValidating: false,
    isSaving: false,
    deletingKeyId: null,
    validateYouTubeApiKey: async () => false,
    testYouTubeKey: async () => false,
    testYouTubeKeyWithQuota: async () => ({ isValid: false }),
    addYouTubeApiKey: async () => false,
    updateYouTubeApiKey: async () => false,
    deleteYouTubeApiKey: async () => false,
    bulkDeleteYouTubeApiKeys: async () => false
  };
};