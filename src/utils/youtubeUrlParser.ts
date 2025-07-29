/**
 * Utility functions for parsing YouTube URLs and extracting channel information
 */

export interface ParsedChannelInfo {
  type: 'channel_id' | 'handle' | 'custom_url' | 'legacy_user' | 'invalid';
  identifier: string | null;
  originalInput: string;
}

/**
 * Extract channel identifier from various YouTube URL formats
 */
export function parseYouTubeUrl(input: string): ParsedChannelInfo {
  // If it's already a channel ID (starts with UC and is 24 chars)
  if (input.startsWith('UC') && input.length === 24 && /^[a-zA-Z0-9_-]+$/.test(input)) {
    return {
      type: 'channel_id',
      identifier: input,
      originalInput: input
    };
  }

  // Handle various YouTube URL formats
  const patterns = [
    // Channel ID format: https://www.youtube.com/channel/UC...
    { pattern: /youtube\.com\/channel\/([a-zA-Z0-9_-]+)/, type: 'channel_id' as const },
    // Custom URL format: https://www.youtube.com/@username
    { pattern: /youtube\.com\/@([a-zA-Z0-9_-]+)/, type: 'handle' as const },
    // Legacy custom URL: https://www.youtube.com/c/username
    { pattern: /youtube\.com\/c\/([a-zA-Z0-9_-]+)/, type: 'custom_url' as const },
    // Legacy user URL: https://www.youtube.com/user/username
    { pattern: /youtube\.com\/user\/([a-zA-Z0-9_-]+)/, type: 'legacy_user' as const },
    // Handle URLs with query parameters
    { pattern: /youtube\.com\/channel\/([a-zA-Z0-9_-]+)(\?|$)/, type: 'channel_id' as const },
    { pattern: /youtube\.com\/@([a-zA-Z0-9_-]+)(\?|$)/, type: 'handle' as const },
    { pattern: /youtube\.com\/c\/([a-zA-Z0-9_-]+)(\?|$)/, type: 'custom_url' as const },
    { pattern: /youtube\.com\/user\/([a-zA-Z0-9_-]+)(\?|$)/, type: 'legacy_user' as const },
  ];

  for (const { pattern, type } of patterns) {
    const match = input.match(pattern);
    if (match) {
      const extracted = match[1];
      // If it's already a channel ID, return it as channel_id type
      if (extracted.startsWith('UC') && extracted.length === 24) {
        return {
          type: 'channel_id',
          identifier: extracted,
          originalInput: input
        };
      }
      // Otherwise, return with the appropriate type
      return {
        type,
        identifier: extracted,
        originalInput: input
      };
    }
  }

  return {
    type: 'invalid',
    identifier: null,
    originalInput: input
  };
}

/**
 * Test function to validate URL parsing
 */
export function testUrlParsing() {
  const testCases = [
    'UC_x5XG1OV2P6uZZ5FSM9Ttw',
    'https://www.youtube.com/channel/UC_x5XG1OV2P6uZZ5FSM9Ttw',
    'https://www.youtube.com/@thecalumjohnsonshow',
    'https://www.youtube.com/c/calumjohnson',
    'https://www.youtube.com/user/calumjohnson',
    'https://www.youtube.com/@thecalumjohnsonshow?feature=shared',
    'https://www.youtube.com/channel/UC_x5XG1OV2P6uZZ5FSM9Ttw?feature=shared',
    'invalid-url',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  ];

  console.log('Testing YouTube URL parsing:');
  testCases.forEach(testCase => {
    const result = parseYouTubeUrl(testCase);
    console.log(`Input: ${testCase}`);
    console.log(`Result: ${JSON.stringify(result, null, 2)}`);
    console.log('---');
  });
}

/**
 * Get a human-readable description of the parsed result
 */
export function getParsedDescription(parsed: ParsedChannelInfo): string {
  switch (parsed.type) {
    case 'channel_id':
      return `Channel ID: ${parsed.identifier}`;
    case 'handle':
      return `Handle: @${parsed.identifier}`;
    case 'custom_url':
      return `Custom URL: ${parsed.identifier}`;
    case 'legacy_user':
      return `Legacy User: ${parsed.identifier}`;
    case 'invalid':
      return 'Invalid format';
    default:
      return 'Unknown format';
  }
} 