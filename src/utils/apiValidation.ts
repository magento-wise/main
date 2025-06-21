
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
  try {
    // Basic format validation
    if (!apiKey.startsWith('sk-ant-') || apiKey.length < 40) {
      return false;
    }

    // Test the API key by making a simple request
    const response = await fetch('https://api.anthropic.com/v1/models', {
      method: 'GET',
      headers: {
        'x-api-key': apiKey,
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01'
      },
    });

    return response.ok;
  } catch (error) {
    console.error('Error validating Anthropic API key:', error);
    return false;
  }
};

export const validateGeminiApiKey = async (apiKey: string): Promise<boolean> => {
  try {
    // Basic format validation
    if (!apiKey.startsWith('AIza') || apiKey.length < 35) {
      return false;
    }

    // Test the API key by making a simple request
    const response = await fetch(`https://generativelanguage.googleapis.com/v1/models?key=${apiKey}`, {
      method: 'GET',
    });

    return response.ok;
  } catch (error) {
    console.error('Error validating Gemini API key:', error);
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
    default:
      return null;
  }
};
