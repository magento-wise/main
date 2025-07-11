
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { LogOut, User, LogIn, UserPlus } from 'lucide-react';

const AuthButton = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  if (user) {
    return (
      <div className="flex items-center space-x-3">
        <div className="flex items-center space-x-2 text-white">
          <User className="w-4 h-4" />
          <span className="text-sm">{user.email}</span>
        </div>
        <Button 
          onClick={() => {
            console.log('Sign out button clicked');
            signOut();
          }}
          variant="ghost"
          size="sm"
          className="text-white hover:bg-white/10 border border-white/20"
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sign Out
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-3">
      <Button 
        onClick={() => navigate('/auth')}
        variant="ghost"
        size="sm"
        className="text-white hover:bg-white/10 border border-white/20"
      >
        <LogIn className="w-4 h-4 mr-2" />
        Log In
      </Button>
      <Button 
        onClick={() => navigate('/auth?mode=signup')}
        className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white"
      >
        <UserPlus className="w-4 h-4 mr-2" />
        Sign Up
      </Button>
    </div>
  );
};

export default AuthButton;
