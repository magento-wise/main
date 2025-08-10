/**
 * Centralized validation utilities to eliminate duplicacy across the codebase
 */

/**
 * Validate OpenAI API key format
 * @param apiKey - API key to validate
 * @returns Validation result
 */
export const validateOpenAIApiKey = async (apiKey: string): Promise<{ valid: boolean; error?: string }> => {
  if (!apiKey) {
    return { valid: false, error: 'API key is required' };
  }

  // Check format (OpenAI keys start with 'sk-')
  if (!apiKey.startsWith('sk-')) {
    return { valid: false, error: 'Invalid OpenAI API key format. Should start with "sk-"' };
  }

  // Check length (OpenAI keys are typically 51 characters)
  if (apiKey.length !== 51) {
    return { valid: false, error: 'Invalid OpenAI API key length' };
  }

  try {
    // Test the API key with a simple request
    const response = await fetch('https://api.openai.com/v1/models', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (response.ok) {
      return { valid: true };
    } else if (response.status === 401) {
      return { valid: false, error: 'Invalid API key' };
    } else if (response.status === 429) {
      return { valid: false, error: 'Rate limit exceeded' };
    } else {
      return { valid: false, error: `API error: ${response.status}` };
    }
  } catch (error) {
    return { valid: false, error: 'Network error while validating API key' };
  }
};

/**
 * Validate Claude API key format
 * @param apiKey - API key to validate
 * @returns Validation result
 */
export const validateClaudeApiKey = async (apiKey: string): Promise<{ valid: boolean; error?: string }> => {
  if (!apiKey) {
    return { valid: false, error: 'API key is required' };
  }

  // Check format (Claude keys start with 'sk-ant-')
  if (!apiKey.startsWith('sk-ant-')) {
    return { valid: false, error: 'Invalid Claude API key format. Should start with "sk-ant-"' };
  }

  try {
    // Test the API key with a simple request
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-haiku-20240307',
        max_tokens: 1,
        messages: [{ role: 'user', content: 'test' }]
      }),
    });

    if (response.ok) {
      return { valid: true };
    } else if (response.status === 401) {
      return { valid: false, error: 'Invalid API key' };
    } else if (response.status === 429) {
      return { valid: false, error: 'Rate limit exceeded' };
    } else {
      return { valid: false, error: `API error: ${response.status}` };
    }
  } catch (error) {
    return { valid: false, error: 'Network error while validating API key' };
  }
};

/**
 * Validate Google API key format
 * @param apiKey - API key to validate
 * @returns Validation result
 */
export const validateGoogleApiKey = async (apiKey: string): Promise<{ valid: boolean; error?: string }> => {
  if (!apiKey) {
    return { valid: false, error: 'API key is required' };
  }

  // Check format (Google API keys are typically 39 characters)
  if (apiKey.length !== 39) {
    return { valid: false, error: 'Invalid Google API key length' };
  }

  try {
    // Test the API key with a simple request
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (response.ok) {
      return { valid: true };
    } else if (response.status === 400) {
      return { valid: false, error: 'Invalid API key' };
    } else if (response.status === 429) {
      return { valid: false, error: 'Rate limit exceeded' };
    } else {
      return { valid: false, error: `API error: ${response.status}` };
    }
  } catch (error) {
    return { valid: false, error: 'Network error while validating API key' };
  }
};

/**
 * Validate YouTube API key format
 * @param apiKey - API key to validate
 * @returns Validation result
 */
export const validateYouTubeApiKey = async (apiKey: string): Promise<{ valid: boolean; error?: string }> => {
  if (!apiKey) {
    return { valid: false, error: 'API key is required' };
  }

  // Check format (YouTube API keys are typically 39 characters)
  if (apiKey.length !== 39) {
    return { valid: false, error: 'Invalid YouTube API key length' };
  }

  try {
    // Test the API key with a simple request
    const response = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&q=test&key=${apiKey}&maxResults=1`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (response.ok) {
      return { valid: true };
    } else if (response.status === 400) {
      return { valid: false, error: 'Invalid API key' };
    } else if (response.status === 403) {
      return { valid: false, error: 'API key not authorized for YouTube Data API' };
    } else if (response.status === 429) {
      return { valid: false, error: 'Rate limit exceeded' };
    } else {
      return { valid: false, error: `API error: ${response.status}` };
    }
  } catch (error) {
    return { valid: false, error: 'Network error while validating API key' };
  }
};

/**
 * Validate YouTube channel ID format
 * @param channelId - Channel ID to validate
 * @returns Validation result
 */
export const validateChannelId = (channelId: string): { valid: boolean; error?: string } => {
  if (!channelId) {
    return { valid: false, error: 'Channel ID is required' };
  }

  // YouTube channel IDs are 24 characters and start with 'UC'
  if (!channelId.startsWith('UC') || channelId.length !== 24) {
    return { valid: false, error: 'Invalid YouTube channel ID format. Should start with "UC" and be 24 characters long' };
  }

  // Check if it contains only valid characters
  const validChars = /^[A-Za-z0-9_-]+$/;
  if (!validChars.test(channelId)) {
    return { valid: false, error: 'Channel ID contains invalid characters' };
  }

  return { valid: true };
};

/**
 * Validate email format
 * @param email - Email to validate
 * @returns Validation result
 */
export const validateEmail = (email: string): { valid: boolean; error?: string } => {
  if (!email) {
    return { valid: false, error: 'Email is required' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { valid: false, error: 'Invalid email format' };
  }

  return { valid: true };
};

/**
 * Validate WordPress connection
 * @param url - WordPress site URL
 * @param username - WordPress username
 * @param password - WordPress password
 * @returns Validation result
 */
export const validateWordPressConnection = async (
  url: string, 
  username: string, 
  password: string
): Promise<{ valid: boolean; error?: string }> => {
  if (!url || !username || !password) {
    return { valid: false, error: 'All WordPress credentials are required' };
  }

  // Validate URL format
  try {
    new URL(url);
  } catch {
    return { valid: false, error: 'Invalid WordPress site URL' };
  }

  try {
    // Test WordPress connection using XML-RPC
    const response = await fetch(`${url}/xmlrpc.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml',
      },
      body: `<?xml version="1.0"?>
<methodCall>
<methodName>wp.getUsersBlogs</methodName>
<params>
<param><value><string>${username}</string></value></param>
<param><value><string>${password}</string></value></param>
</params>
</methodCall>`,
    });

    if (response.ok) {
      const text = await response.text();
      if (text.includes('fault') || text.includes('error')) {
        return { valid: false, error: 'Invalid WordPress credentials' };
      }
      return { valid: true };
    } else {
      return { valid: false, error: `WordPress connection failed: ${response.status}` };
    }
  } catch (error) {
    return { valid: false, error: 'Network error while connecting to WordPress' };
  }
};

/**
 * Validate form field based on type
 * @param value - Field value
 * @param type - Field type
 * @param required - Whether field is required
 * @returns Validation result
 */
export const validateFormField = (
  value: any, 
  type: 'text' | 'email' | 'number' | 'url' | 'phone', 
  required: boolean = false
): { valid: boolean; error?: string } => {
  // Check if required field is empty
  if (required && (!value || value.toString().trim() === '')) {
    return { valid: false, error: 'This field is required' };
  }

  // If not required and empty, it's valid
  if (!value || value.toString().trim() === '') {
    return { valid: true };
  }

  const stringValue = value.toString().trim();

  switch (type) {
    case 'email':
      return validateEmail(stringValue);
    
    case 'url':
      try {
        new URL(stringValue);
        return { valid: true };
      } catch {
        return { valid: false, error: 'Invalid URL format' };
      }
    
    case 'number':
      if (isNaN(Number(stringValue))) {
        return { valid: false, error: 'Must be a valid number' };
      }
      return { valid: true };
    
    case 'phone':
      const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
      if (!phoneRegex.test(stringValue.replace(/[\s\-\(\)]/g, ''))) {
        return { valid: false, error: 'Invalid phone number format' };
      }
      return { valid: true };
    
    case 'text':
    default:
      return { valid: true };
  }
};

/**
 * Mask API key for display (show only first and last few characters)
 * @param apiKey - API key to mask
 * @returns Masked API key
 */
export const maskApiKey = (apiKey: string): string => {
  if (!apiKey || apiKey.length < 8) {
    return '***';
  }
  
  const prefix = apiKey.substring(0, 4);
  const suffix = apiKey.substring(apiKey.length - 4);
  const maskedLength = apiKey.length - 8;
  const maskedPart = '*'.repeat(Math.min(maskedLength, 8));
  
  return `${prefix}${maskedPart}${suffix}`;
};

/**
 * Check if a value is a valid UUID
 * @param value - Value to check
 * @returns Whether value is a valid UUID
 */
export const isValidUUID = (value: string): boolean => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(value);
};

/**
 * Validate hierarchical prompt format
 * @param prompt - Prompt to validate
 * @returns Validation result
 */
export const validateHierarchicalPrompt = (prompt: string): { valid: boolean; error?: string } => {
  if (!prompt || prompt.trim().length === 0) {
    return { valid: false, error: 'Prompt cannot be empty' };
  }

  // Check for required sections
  const requiredSections = ['CRITICAL INSTRUCTION HIERARCHY', 'USER PREFERENCES', 'PLATFORM DEFAULTS'];
  const missingSections = requiredSections.filter(section => !prompt.includes(section));
  
  if (missingSections.length > 0) {
    return { valid: false, error: `Missing required sections: ${missingSections.join(', ')}` };
  }

  // Check for hardcoded prompts
  const hardcodedPatterns = [
    /Generate a comprehensive.*article/i,
    /Create.*content/i,
    /Write.*article/i
  ];

  const hasHardcodedPrompt = hardcodedPatterns.some(pattern => pattern.test(prompt));
  if (hasHardcodedPrompt) {
    return { valid: false, error: 'Prompt contains hardcoded content generation instructions' };
  }

  return { valid: true };
};
