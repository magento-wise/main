
import { WordPressApiConfig } from './types';

export class WordPressAuth {
  private config: WordPressApiConfig;
  
  constructor(config: WordPressApiConfig) {
    this.config = config;
  }
  
  getAuthHeaders() {
    const credentials = btoa(`${this.config.username}:${this.config.password}`);
    return {
      'Authorization': `Basic ${credentials}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    };
  }
}
