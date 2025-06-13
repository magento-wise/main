
export interface AuthValidationResult {
  method: string;
  success: boolean;
  error?: string;
  details?: any;
  httpStatus?: number;
}

export interface WordPressAuthValidatorProps {
  wordpressUrl: string;
  username: string;
  password: string;
  onValidationComplete?: (results: AuthValidationResult[]) => void;
}
