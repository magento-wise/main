
export interface WordPressApiConfig {
  baseURL: string;
  username: string;
  password: string;
  timeout?: number;
}

export interface WordPressPost {
  title: string;
  content: string;
  status: 'draft' | 'publish' | 'private' | 'pending';
  excerpt?: string;
  categories?: number[];
  tags?: number[];
  author?: number;
  featured_media?: number;
  meta?: Record<string, string>;
}

export interface ConnectionValidationResult {
  success: boolean;
  error?: string;
  errorType?: 'CORS_ERROR' | 'AUTH_ERROR' | 'CONNECTION_ERROR' | 'API_ERROR';
  solution?: string;
  userInfo?: any;
  wpVersion?: string;
  permissions?: string[];
}

export interface WordPressUser {
  id: number;
  name: string;
  username: string;
  email: string;
  roles: string[];
}

export interface WordPressCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
  count: number;
}

export interface SiteHealthResult {
  accessible: boolean;
  latency: number;
  version: string | null;
}
