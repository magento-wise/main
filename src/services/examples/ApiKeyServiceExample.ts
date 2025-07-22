import { ApiKeyService } from '@/services/ApiKeyService';

/**
 * Example: Using ApiKeyService with OpenAI API calls
 */
export class OpenAIService {
  static async generateText(prompt: string): Promise<string> {
    let apiKey: string | undefined;
    let keyId: string | undefined;
    
    try {
      // Get API key using intelligent rotation
      const result = await ApiKeyService.getApiKey('openai');
      apiKey = result.apiKey;
      keyId = result.keyId;
      
      console.log('🚀 Making OpenAI API call with rotated key');
      
      // Make the actual API call
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4.1-2025-04-14',
          messages: [
            { role: 'user', content: prompt }
          ],
          max_tokens: 150
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`OpenAI API error: ${response.status} ${errorText}`);
      }

      const data = await response.json();
      const generatedText = data.choices[0].message.content;
      
      // Record successful usage (estimated token count)
      const estimatedTokens = Math.ceil((prompt.length + generatedText.length) / 4);
      await ApiKeyService.recordUsage(keyId, estimatedTokens);
      
      console.log('✅ OpenAI API call successful, usage recorded');
      return generatedText;
      
    } catch (error) {
      console.error('❌ OpenAI API call failed:', error);
      
      // Record error if we have a key ID
      if (keyId) {
        await ApiKeyService.recordError(keyId, `OpenAI API error: ${error}`);
      }
      
      throw error;
    }
  }
}

/**
 * Example: Using ApiKeyService with Claude API calls
 */
export class ClaudeService {
  static async generateText(prompt: string): Promise<string> {
    let keyId: string | undefined;
    
    try {
      const result = await ApiKeyService.getApiKey('claude');
      keyId = result.keyId;
      
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${result.apiKey}`,
          'Content-Type': 'application/json',
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-3-sonnet-20240229',
          max_tokens: 150,
          messages: [
            { role: 'user', content: prompt }
          ]
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Claude API error: ${response.status} ${errorText}`);
      }

      const data = await response.json();
      const generatedText = data.content[0].text;
      
      // Record usage
      const estimatedTokens = Math.ceil((prompt.length + generatedText.length) / 4);
      await ApiKeyService.recordUsage(keyId, estimatedTokens);
      
      return generatedText;
      
    } catch (error) {
      console.error('❌ Claude API call failed:', error);
      
      if (keyId) {
        await ApiKeyService.recordError(keyId, `Claude API error: ${error}`);
      }
      
      throw error;
    }
  }
}

/**
 * Example: YouTube Data API with quota management
 */
export class YouTubeService {
  static async getVideoDetails(videoId: string): Promise<any> {
    let keyId: string | undefined;
    
    try {
      const result = await ApiKeyService.getApiKey('youtube');
      keyId = result.keyId;
      
      const url = `https://www.googleapis.com/youtube/v3/videos?id=${videoId}&part=snippet,statistics&key=${result.apiKey}`;
      const response = await fetch(url);

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`YouTube API error: ${response.status} ${errorText}`);
      }

      const data = await response.json();
      
      // YouTube API typically counts 1 unit per request
      await ApiKeyService.recordUsage(keyId, 1);
      
      return data;
      
    } catch (error) {
      console.error('❌ YouTube API call failed:', error);
      
      if (keyId) {
        await ApiKeyService.recordError(keyId, `YouTube API error: ${error}`);
      }
      
      throw error;
    }
  }
}

/**
 * Example: Batch operations with quota management
 */
export class BatchAPIService {
  static async processMultipleRequests(prompts: string[], provider: 'openai' | 'claude'): Promise<string[]> {
    const results: string[] = [];
    
    for (const prompt of prompts) {
      try {
        let result: string;
        
        if (provider === 'openai') {
          result = await OpenAIService.generateText(prompt);
        } else {
          result = await ClaudeService.generateText(prompt);
        }
        
        results.push(result);
        
        // Small delay between requests to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.error(`Failed to process prompt: "${prompt.substring(0, 50)}..."`, error);
        results.push('Error: Failed to generate content');
      }
    }
    
    return results;
  }
}

/**
 * Example: Administrative functions
 */
export class APIKeyAdmin {
  static async resetDailyQuotas(): Promise<void> {
    console.log('🔄 Resetting daily quotas for all providers');
    await ApiKeyService.resetQuotas();
  }
  
  static async getProviderStatus(): Promise<void> {
    const stats = await ApiKeyService.getUsageStats();
    
    console.log('📊 API Key Usage Statistics:');
    stats.forEach(stat => {
      console.log(`${stat.provider}: ${stat.active_keys}/${stat.total_keys} active, ${stat.total_usage}/${stat.total_limit} quota used`);
    });
  }
  
  static async diagnoseProvider(provider: string): Promise<void> {
    const keys = await ApiKeyService.getProviderKeys(provider);
    
    console.log(`🔍 Diagnosis for ${provider}:`);
    keys.forEach(key => {
      const usagePercent = ((key.daily_quota_used / key.daily_quota_limit) * 100).toFixed(1);
      console.log(`  Key ${key.id.substring(0, 8)}: ${key.status} (${usagePercent}% quota used, ${key.error_count} errors)`);
    });
  }
}