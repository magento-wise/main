// Temporarily disabled - requires database schema updates
export const useYouTubeApiKey = () => {
  return {
    apiKey: '',
    setApiKey: () => {},
    isApiKeyValid: false,
    isValidating: false,
    saveApiKey: async (key: string) => false,
    addApiKey: async () => false,
    loading: false
  };
};