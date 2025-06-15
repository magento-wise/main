
import { WordPressHttpClient } from './httpClient';
import { WordPressPost } from './types';

export class WordPressPostManager {
  private httpClient: WordPressHttpClient;
  
  constructor(httpClient: WordPressHttpClient) {
    this.httpClient = httpClient;
  }
  
  async createPost(postData: WordPressPost) {
    try {
      console.log('Creating WordPress post:', postData);
      const result = await this.httpClient.makeRequest('/posts', {
        method: 'POST',
        body: JSON.stringify(postData)
      });
      console.log('Post created successfully:', result);
      return { success: true, post: result };
    } catch (error) {
      console.error('Failed to create post:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }
  
  async updatePost(postId: number, postData: Partial<WordPressPost>) {
    try {
      console.log('Updating WordPress post:', postId, postData);
      const result = await this.httpClient.makeRequest(`/posts/${postId}`, {
        method: 'PUT',
        body: JSON.stringify(postData)
      });
      console.log('Post updated successfully:', result);
      return { success: true, post: result };
    } catch (error) {
      console.error('Failed to update post:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }
  
  async getPost(postId: number) {
    try {
      const post = await this.httpClient.makeRequest(`/posts/${postId}`);
      return { success: true, post };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }
  
  async getPosts(params: Record<string, string | number> = {}) {
    try {
      const queryString = new URLSearchParams(
        Object.entries(params).map(([key, value]) => [key, String(value)])
      ).toString();
      
      const endpoint = queryString ? `/posts?${queryString}` : '/posts';
      const posts = await this.httpClient.makeRequest(endpoint);
      return { success: true, posts };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }
}
