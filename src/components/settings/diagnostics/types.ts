
export interface AuthValidationResult {
  method: string;
  success: boolean;
  error?: string;
  errorType?: 'CORS_ERROR' | 'AUTH_ERROR' | 'CONNECTION_ERROR' | 'API_ERROR';
  solution?: string;
  details?: {
    userInfo?: any;
    latency?: number;
    message?: string;
    wpVersion?: string;
    permissions?: string[];
    httpStatus?: number;
    corsHeaders?: boolean;
    recommendation?: string;
    pluginWorking?: boolean;
    indicators?: string[];
    networkError?: boolean;
    apiNamespaces?: string[];
    status?: string;
    responsePreview?: string;
    userId?: string;
    diagnosis?: string;
    authHeader?: string;
    siteName?: string;
    userName?: string;
    serverResponse?: string;
    serverHeader?: string;
    description?: string;
  };
}

export interface WordPressAuthValidatorProps {
  wordpressUrl: string;
  username: string;
  password: string;
  onValidationComplete?: (results: AuthValidationResult[]) => void;
}
