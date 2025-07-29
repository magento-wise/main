// API Proxy Utility Functions

interface ProxyConfig {
  baseUrl: string;
  headers?: Record<string, string>;
  timeout?: number;
}

const PROXY_CONFIGS = {
  youtube: {
    baseUrl: '/api/youtube',
    headers: {
      'Content-Type': 'application/json',
    },
    timeout: 10000,
  },
  openai: {
    baseUrl: '/api/openai',
    headers: {
      'Content-Type': 'application/json',
    },
    timeout: 30000,
  },
  supabase: {
    baseUrl: '/api/supabase',
    headers: {
      'Content-Type': 'application/json',
    },
    timeout: 10000,
  },
} as const;

export class ApiProxy {
  private config: ProxyConfig;

  constructor(service: keyof typeof PROXY_CONFIGS) {
    this.config = PROXY_CONFIGS[service];
  }

  async request<T = any>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.config.baseUrl}${endpoint}`;
    const headers = {
      ...this.config.headers,
      ...options.headers,
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status} ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }

  async get<T = any>(endpoint: string, params?: Record<string, string>): Promise<T> {
    const url = new URL(endpoint, this.config.baseUrl);
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        url.searchParams.append(key, value);
      });
    }

    return this.request<T>(url.pathname + url.search);
  }

  async post<T = any>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async put<T = any>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async delete<T = any>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'DELETE',
    });
  }
}

// Convenience functions
export const youtubeProxy = new ApiProxy('youtube');
export const openaiProxy = new ApiProxy('openai');
export const supabaseProxy = new ApiProxy('supabase');

// YouTube API specific functions
export const youtubeApi = {
  async searchChannels(query: string, apiKey: string) {
    return youtubeProxy.get('/youtube/v3/search', {
      part: 'snippet',
      q: query,
      type: 'channel',
      maxResults: '1',
      key: apiKey,
    });
  },

  async getChannelInfo(channelId: string, apiKey: string) {
    return youtubeProxy.get('/youtube/v3/channels', {
      part: 'snippet,statistics',
      id: channelId,
      key: apiKey,
    });
  },

  async getVideos(channelId: string, apiKey: string) {
    return youtubeProxy.get('/youtube/v3/search', {
      part: 'snippet',
      channelId,
      type: 'video',
      order: 'date',
      maxResults: '50',
      key: apiKey,
    });
  },
};

// OpenAI API specific functions
export const openaiApi = {
  async createChatCompletion(messages: any[], model = 'gpt-4') {
    return openaiProxy.post('/v1/chat/completions', {
      model,
      messages,
      temperature: 0.7,
      max_tokens: 1000,
    });
  },

  async createCompletion(prompt: string, model = 'gpt-4') {
    return openaiProxy.post('/v1/completions', {
      model,
      prompt,
      temperature: 0.7,
      max_tokens: 1000,
    });
  },
};

// Supabase API specific functions
export const supabaseApi = {
  async query(table: string, params?: Record<string, any>) {
    return supabaseProxy.get('', {
      path: table,
      ...params,
    });
  },

  async insert(table: string, data: any) {
    return supabaseProxy.post('', {
      path: table,
      data,
    });
  },

  async update(table: string, data: any, id: string) {
    return supabaseProxy.put('', {
      path: `${table}?id=eq.${id}`,
      data,
    });
  },

  async delete(table: string, id: string) {
    return supabaseProxy.delete('', {
      path: `${table}?id=eq.${id}`,
    });
  },
}; 