
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import GoogleSignInButton from './GoogleSignInButton';
import AppleSignInButton from './AppleSignInButton';
import SignInForm from './SignInForm';
import SignUpForm from './SignUpForm';

interface AuthFormProps {
  isLogin: boolean;
  onToggleMode: () => void;
  onForgotPassword: () => void;
}

const AuthForm = ({ isLogin, onToggleMode, onForgotPassword }: AuthFormProps) => {
  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <GoogleSignInButton />
        <AppleSignInButton />
      </div>

      <div className="relative">
        <Separator className="bg-white/20" />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="bg-slate-900 px-2 text-gray-400 text-sm">or</span>
        </div>
      </div>

      {isLogin ? (
        <SignInForm onForgotPassword={onForgotPassword} />
      ) : (
        <SignUpForm />
      )}

      <Separator className="bg-white/20" />

      <div className="text-center">
        <div className="space-y-2">
          <p className="text-gray-400 text-sm">
            {isLogin ? "Don't have an account?" : "Already have an account?"}
          </p>
          <Button
            onClick={onToggleMode}
            variant="link"
            className="text-blue-400 hover:text-blue-300 p-0"
          >
            {isLogin ? 'Sign up here' : 'Sign in here'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AuthForm;
