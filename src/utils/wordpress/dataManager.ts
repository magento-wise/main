
import { WordPressHttpClient } from './httpClient';
import { WordPressUser, WordPressCategory } from './types';

export class WordPressDataManager {
  private httpClient: WordPressHttpClient;
  
  constructor(httpClient: WordPressHttpClient) {
    this.httpClient = httpClient;
  }

  async getUsers(): Promise<WordPressUser[]> {
    try {
      const users = await this.httpClient.makeRequest('/users');
      return users;
    } catch (error) {
      console.error('Failed to get users:', error);
      return [];
    }
  }

  async getCategories(): Promise<WordPressCategory[]> {
    try {
      const categories = await this.httpClient.makeRequest('/categories');
      return categories;
    } catch (error) {
      console.error('Failed to get categories:', error);
      return [];
    }
  }
}
