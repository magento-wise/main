import { UnifiedAPIService } from '../UnifiedAPIService';
import { RotatingAPIService } from '../RotatingAPIService';

export interface OpenAICompletionRequest {
  model: string;
  messages: Array<{ role: string; content: string }>;
  max_tokens?: number;
  temperature?: number;
}

export interface OpenAICompletionResponse {
  choices: Array<{
    message: {
      content: string;
      role: string;
    };
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface OpenAIImageRequest {
  prompt: string;
  model?: 'dall-e-3' | 'dall-e-2' | 'gpt-image-1';
  n?: number;
  size?: string;
  quality?: 'standard' | 'hd';
}

export interface OpenAIImageResponse {
  data: Array<{
    url: string;
    b64_json?: string;
  }>;
}

export class OpenAIService {
  private static async makeRequest<T>(endpoint: string, body: any): Promise<T> {
    const result = await UnifiedAPIService.call<T>('openai', async (apiKey: string) => {
      const response = await fetch(`https://api.openai.com/v1${endpoint}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        const error = new Error(`OpenAI API error: ${response.status} - ${errorBody}`);
        (error as any).status = response.status;
        (error as any).response = { status: response.status, data: errorBody };
        throw error;
      }

      return response.json();
    });

    if (!result.success) {
      throw new Error(result.error || 'OpenAI API call failed');
    }
    return result.data!;
  }

  static async createCompletion(request: OpenAICompletionRequest): Promise<OpenAICompletionResponse> {
    return this.makeRequest<OpenAICompletionResponse>('/chat/completions', request);
  }

  static async generateImage(request: OpenAIImageRequest): Promise<OpenAIImageResponse> {
    return this.makeRequest<OpenAIImageResponse>('/images/generations', request);
  }

  static async createEmbedding(input: string | string[], model: string = 'text-embedding-ada-002') {
    return this.makeRequest('/embeddings', {
      input,
      model,
    });
  }

  static async testConnection(): Promise<{ valid: boolean; message: string }> {
    try {
      const result = await UnifiedAPIService.call('openai', async (apiKey: string, keyId?: string) => {
        console.log(`🔍 OpenAIService: Testing connection with key: ${keyId?.substring(0, 8)}...`);
        
        const response = await fetch('https://api.openai.com/v1/models', {
          headers: {
            'Authorization': `Bearer ${apiKey}`,
          },
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${await response.text()}`);
        }

        return response.json();
      });

      if (result.success) {
        return { valid: true, message: 'OpenAI API connection successful' };
      } else {
        return { valid: false, message: result.error || 'Connection failed' };
      }
    } catch (error: any) {
      return { valid: false, message: error?.message || 'Connection failed' };
    }
  }
}