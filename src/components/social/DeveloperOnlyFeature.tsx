
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const DEVELOPER_ACCOUNTS = [
  'yacov@ygl.co.il', // Main developer account
];

function isDeveloperAccount(userEmail: string): boolean {
  return DEVELOPER_ACCOUNTS.includes(userEmail);
}

interface DeveloperOnlyFeatureProps {
  children: React.ReactNode;
}

interface DeveloperAccount {
  id: string;
  user_id: string;
  email: string;
  added_by: string | null;
  created_at: string;
  updated_at: string;
}

const DeveloperOnlyFeature = ({ children }: DeveloperOnlyFeatureProps) => {
  const { user } = useAuth();
  
  // Check if user is in the additional developers table
  const { data: isDeveloper, isLoading } = useQuery({
    queryKey: ['isDeveloper', user?.id],
    queryFn: async () => {
      if (!user) return false;
      
      // First check if they're in the original developer list
      if (isDeveloperAccount(user.email || '')) {
        return true;
      }
      
      // Then check if they're in the developer_accounts table
      const { data, error } = await supabase
        .from('developer_accounts')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (error) {
        console.error('Error checking developer status:', error);
        return false;
      }
      
      return !!data;
    },
    enabled: !!user
  });
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center p-8 bg-white/5 backdrop-blur-md border border-white/10 rounded-lg">
          <h3 className="text-lg font-semibold text-white mb-2">Verifying Access...</h3>
          <p className="text-gray-300">Checking developer permissions...</p>
        </div>
      </div>
    );
  }
  
  if (!user || !isDeveloper) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center p-8 bg-white/5 backdrop-blur-md border border-white/10 rounded-lg">
          <h3 className="text-lg font-semibold text-white mb-2">Feature Under Development</h3>
          <p className="text-gray-300">This feature is currently in beta testing.</p>
        </div>
      </div>
    );
  }
  return <>{children}</>;
};

export default DeveloperOnlyFeature;
export { isDeveloperAccount, DEVELOPER_ACCOUNTS };
