
import { WordPressApiConfig, WordPressPost, ConnectionValidationResult, WordPressUser, WordPressCategory, SiteHealthResult } from './wordpress/types';
import { WordPressHttpClient } from './wordpress/httpClient';
import { WordPressConnectionValidator } from './wordpress/connectionValidator';
import { WordPressPostManager } from './wordpress/postManager';
import { WordPressDataManager } from './wordpress/dataManager';
import { WordPressMediaManager } from './wordpress/mediaManager';
import { WordPressHealthChecker } from './wordpress/healthChecker';

export type { WordPressPost, ConnectionValidationResult, WordPressUser, WordPressCategory } from './wordpress/types';

export class WordPressApiClient {
  private httpClient: WordPressHttpClient;
  private connectionValidator: WordPressConnectionValidator;
  private postManager: WordPressPostManager;
  private dataManager: WordPressDataManager;
  private mediaManager: WordPressMediaManager;
  private healthChecker: WordPressHealthChecker;
  
  constructor(config: WordPressApiConfig) {
    this.httpClient = new WordPressHttpClient(config);
    this.connectionValidator = new WordPressConnectionValidator(this.httpClient);
    this.postManager = new WordPressPostManager(this.httpClient);
    this.dataManager = new WordPressDataManager(this.httpClient);
    this.mediaManager = new WordPressMediaManager(config);
    this.healthChecker = new WordPressHealthChecker(this.httpClient);
  }
  
  // Connection methods
  async validateConnection(): Promise<ConnectionValidationResult> {
    return this.connectionValidator.validateConnection();
  }

  async testConnection() {
    return this.connectionValidator.testConnection();
  }

  // Data methods
  async getUsers(): Promise<WordPressUser[]> {
    return this.dataManager.getUsers();
  }

  async getCategories(): Promise<WordPressCategory[]> {
    return this.dataManager.getCategories();
  }
  
  // Post methods
  async createPost(postData: WordPressPost) {
    return this.postManager.createPost(postData);
  }
  
  async updatePost(postId: number, postData: Partial<WordPressPost>) {
    return this.postManager.updatePost(postId, postData);
  }
  
  async getPost(postId: number) {
    return this.postManager.getPost(postId);
  }
  
  async getPosts(params: Record<string, string | number> = {}) {
    return this.postManager.getPosts(params);
  }

  // Media methods
  async uploadMedia(file: File, title?: string, alt?: string) {
    return this.mediaManager.uploadMedia(file, title, alt);
  }

  // Health methods
  async getSiteHealth(): Promise<SiteHealthResult> {
    return this.healthChecker.getSiteHealth();
  }
}

// Factory function to create WordPress client
export function createWordPressClient(baseURL: string, username: string, password: string): WordPressApiClient {
  return new WordPressApiClient({
    baseURL: baseURL.replace(/\/$/, ''), // Remove trailing slash
    username,
    password
  });
}
