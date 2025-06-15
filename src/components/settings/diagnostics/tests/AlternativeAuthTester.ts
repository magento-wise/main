
import { AuthValidationResult } from '../types';
import { JSONBasicAuthTester } from './JSONBasicAuthTester';

export class AlternativeAuthTester {
  static async testAlternativeAuthMethods(url: string, username: string, password: string): Promise<AuthValidationResult[]> {
    const results: AuthValidationResult[] = [];
    
    // Test Application Password Auth
    const appPasswordResult = await JSONBasicAuthTester.testApplicationPasswordAuth(url, username, password);
    results.push(appPasswordResult);
    
    return results;
  }
}

// Export standalone functions for compatibility
export const testAlternativeAuthMethods = AlternativeAuthTester.testAlternativeAuthMethods;
