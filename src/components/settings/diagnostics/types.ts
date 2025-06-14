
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
  };
}

export interface WordPressAuthValidatorProps {
  wordpressUrl: string;
  username: string;
  password: string;
  onValidationComplete?: (results: AuthValidationResult[]) => void;
}
