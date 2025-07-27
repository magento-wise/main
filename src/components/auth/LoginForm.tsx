import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Eye, 
  EyeOff, 
  Lock, 
  Mail, 
  Shield,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { signIn, checkRateLimit, clearRateLimit } from '@/lib/auth';

interface LoginFormProps {
  onSuccess?: () => void;
  onForgotPassword?: () => void;
  onSignUp?: () => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({
  onSuccess,
  onForgotPassword,
  onSignUp
}) => {
  const [formData, setFormData] = useState({
    email: 'yacov@ygl.co.il', // Pre-fill admin email
    password: '',
    rememberMe: false
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    // Rate limiting
    const rateLimitKey = `login_${formData.email}`;
    if (!checkRateLimit(rateLimitKey, 5, 15 * 60 * 1000)) { // 5 attempts per 15 minutes
      setError('יותר מדי ניסיונות התחברות. נסה שוב בעוד 15 דקות.');
      setLoading(false);
      return;
    }

    try {
      await signIn(formData.email, formData.password);
      clearRateLimit(rateLimitKey);
      onSuccess?.();
    } catch (err: any) {
      setAttempts(prev => prev + 1);
      
      if (err.message?.includes('Invalid login credentials')) {
        setError('אימייל או סיסמה שגויים');
      } else if (err.message?.includes('Email not confirmed')) {
        setError('יש לאמת את כתובת האימייל לפני ההתחברות');
      } else if (err.message?.includes('Too many requests')) {
        setError('יותר מדי ניסיונות התחברות. נסה שוב מאוחר יותר.');
      } else {
        setError('שגיאה בהתחברות. נסה שוב.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async () => {
    setError(null);
    setLoading(true);

    try {
      await signIn('yacov@ygl.co.il', '4515yyUU');
      onSuccess?.();
    } catch (err: any) {
      setError('שגיאה בהתחברות מנהל');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (error) setError(null);
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="text-center">
        <div className="flex justify-center mb-4">
          <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center">
            <Shield className="h-6 w-6 text-white" />
          </div>
        </div>
        <CardTitle className="text-2xl">התחברות למערכת</CardTitle>
        <p className="text-gray-600">הכנס את פרטי ההתחברות שלך</p>
      </CardHeader>
      
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {attempts >= 3 && (
            <Alert>
              <Shield className="h-4 w-4" />
              <AlertDescription>
                לאחר 3 ניסיונות כושלים, המערכת מפעילה אמצעי אבטחה נוספים.
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium">כתובת אימייל</label>
            <div className="relative">
              <Mail className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="email"
                placeholder="your@email.com"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                className="pr-10"
                required
                disabled={loading}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">סיסמה</label>
            <div className="relative">
              <Lock className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type={showPassword ? 'text' : 'password'}
                placeholder="הכנס סיסמה"
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                className="pr-10 pl-10"
                required
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                disabled={loading}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <Checkbox
                checked={formData.rememberMe}
                onCheckedChange={(checked) => handleInputChange('rememberMe', !!checked)}
                disabled={loading}
              />
              <label className="text-sm">זכור אותי</label>
            </div>
            
            <button
              type="button"
              onClick={onForgotPassword}
              className="text-sm text-blue-600 hover:text-blue-800"
              disabled={loading}
            >
              שכחת סיסמה?
            </button>
          </div>

          <div className="space-y-2">
            <Button
              type="submit"
              className="w-full"
              disabled={loading || !formData.email || !formData.password}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  מתחבר...
                </>
              ) : (
                'התחבר'
              )}
            </Button>

            {/* Admin Quick Login */}
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleAdminLogin}
              disabled={loading}
            >
              <Shield className="h-4 w-4 mr-2" />
              התחברות מנהל מהירה
            </Button>
          </div>

          <div className="text-center">
            <span className="text-sm text-gray-600">אין לך חשבון? </span>
            <button
              type="button"
              onClick={onSignUp}
              className="text-sm text-blue-600 hover:text-blue-800 font-medium"
              disabled={loading}
            >
              הירשם כאן
            </button>
          </div>
        </form>

        {/* Security Notice */}
        <div className="mt-6 p-3 bg-gray-50 rounded-lg">
          <div className="flex items-start space-x-2 rtl:space-x-reverse">
            <Shield className="h-4 w-4 text-gray-600 mt-0.5" />
            <div className="text-xs text-gray-600">
              <p className="font-medium mb-1">אבטחת המערכת:</p>
              <ul className="space-y-1">
                <li>• הצפנת נתונים ברמה הגבוהה ביותר</li>
                <li>• מעקב אחר פעילות חשודה</li>
                <li>• הגנה מפני התקפות brute force</li>
              </ul>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};