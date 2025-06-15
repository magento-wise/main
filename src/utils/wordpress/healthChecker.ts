
import { WordPressHttpClient } from './httpClient';
import { SiteHealthResult } from './types';

export class WordPressHealthChecker {
  private httpClient: WordPressHttpClient;
  
  constructor(httpClient: WordPressHttpClient) {
    this.httpClient = httpClient;
  }

  async getSiteHealth(): Promise<SiteHealthResult> {
    try {
      const start = Date.now();
      // This first request checks for basic authenticated API access
      await this.httpClient.makeRequest('/');
      const latency = Date.now() - start;

      let wpVersion: string | null = null;
      try {
        // This second request attempts to get user-specific data, including WP version
        const userData = await this.httpClient.makeRequest('/users/me');
        if (userData && userData.wp_version) {
          wpVersion = userData.wp_version;
        } else {
          wpVersion = 'Unknown';
        }
      } catch (e) {
        // If this fails, it might be an auth issue, but the site is still accessible.
        // We just can't fetch the version.
        console.warn('Could not fetch user data to get WP version, but site is connectable.');
        wpVersion = null;
      }

      return {
        accessible: true,
        latency,
        version: wpVersion,
      };
    } catch (error) {
      // Always include the 'version' key for consistent type usage
      return {
        accessible: false,
        latency: 0,
        version: null
      };
    }
  }
}
