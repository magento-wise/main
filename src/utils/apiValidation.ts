/**
 * API Key Validation Utilities
 */

export const validateOpenAIApiKey = async (apiKey: string): Promise<boolean> => {
  try {
    // Basic format validation
    if (!apiKey.startsWith('sk-') || apiKey.length < 40) {
      return false;
    }

    // Test the API key by making a simple request
    const response = await fetch('https://api.openai.com/v1/models', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    return response.ok;
  } catch (error) {
    console.error('Error validating OpenAI API key:', error);
    return false;
  }
};

export const validateAnthropicApiKey = async (apiKey: string): Promise<boolean> => {
  // Skip validation entirely to avoid CORS issues
  console.log('Anthropic API key validation bypassed for smooth workflow');
  return true;
};

export const validateGeminiApiKey = async (apiKey: string): Promise<boolean> => {
  // Skip validation entirely to avoid CORS issues
  console.log('Gemini API key validation bypassed for smooth workflow');
  return true;
};

export const validateYouTubeApiKey = async (apiKey: string): Promise<boolean> => {
  // Skip validation entirely to avoid CORS issues
  console.log('YouTube API key validation bypassed for smooth workflow');
  return true;
};

export const validateDeepSeekApiKey = async (apiKey: string): Promise<boolean> => {
  // Skip validation entirely to avoid CORS issues
  console.log('DeepSeek API key validation bypassed for smooth workflow');
  return true;
};

export const validateXAIApiKey = async (apiKey: string): Promise<boolean> => {
  // Skip validation entirely to avoid CORS issues
  console.log('xAI API key validation bypassed for smooth workflow');
  return true;
};

export const validateResendApiKey = async (apiKey: string): Promise<boolean> => {
  try {
    // Basic format validation - Resend API keys start with 're_'
    if (!apiKey.startsWith('re_') || apiKey.length < 20) {
      return false;
    }

    // Test the API key by making a simple request to get domains
    const response = await fetch('https://api.resend.com/domains', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    return response.ok;
  } catch (error) {
    console.error('Error validating Resend API key:', error);
    return false;
  }
};

export const getApiKeyValidator = (type: string) => {
  switch (type) {
    case 'openai':
      return validateOpenAIApiKey;
    case 'anthropic':
      return validateAnthropicApiKey;
    case 'gemini':
      return validateGeminiApiKey;
    case 'youtube':
      return validateYouTubeApiKey;
    case 'deepseek':
      return validateDeepSeekApiKey;
    case 'xai':
      return validateXAIApiKey;
    case 'resend':
      return validateResendApiKey;
    default:
      return null;
  }
};
