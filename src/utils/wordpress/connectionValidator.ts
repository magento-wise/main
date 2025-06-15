
import { WordPressHttpClient } from './httpClient';
import { ConnectionValidationResult } from './types';

export class WordPressConnectionValidator {
  private httpClient: WordPressHttpClient;
  
  constructor(httpClient: WordPressHttpClient) {
    this.httpClient = httpClient;
  }
  
  async validateConnection(): Promise<ConnectionValidationResult> {
    try {
      console.log('Testing WordPress connection...');
      const userData = await this.httpClient.makeRequest('/users/me');
      console.log('WordPress connection successful:', userData);
      return { 
        success: true, 
        userInfo: userData,
        wpVersion: userData.wp_version || 'Unknown'
      };
    } catch (error) {
      console.error('WordPress connection failed:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  async testConnection() {
    try {
      console.log('Testing WordPress connection...');
      const userData = await this.httpClient.makeRequest('/users/me');
      console.log('WordPress connection successful:', userData);
      return { 
        success: true, 
        user: userData,
        message: 'Connection successful'
      };
    } catch (error) {
      console.error('WordPress connection failed:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error',
        message: 'Connection failed'
      };
    }
  }
}
