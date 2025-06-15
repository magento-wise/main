
import { WordPressApiConfig } from './types';
import { WordPressAuth } from './auth';

export class WordPressMediaManager {
  private config: WordPressApiConfig;
  private auth: WordPressAuth;
  
  constructor(config: WordPressApiConfig) {
    this.config = config;
    this.auth = new WordPressAuth(config);
  }

  async uploadMedia(file: File, title?: string, alt?: string) {
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (title) formData.append('title', title);
      if (alt) formData.append('alt_text', alt);

      const response = await fetch(`${this.config.baseURL}/wp-json/wp/v2/media`, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${btoa(`${this.config.username}:${this.config.password}`)}`
        },
        body: formData
      });

      if (response.ok) {
        const media = await response.json();
        return { success: true, data: media };
      } else {
        throw new Error(`Upload failed: ${response.statusText}`);
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
}
