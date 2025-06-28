
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

const AuthDebug = () => {
  const { user, loading } = useAuth();

  const handleTestAuth = async () => {
    console.log('Testing auth...');
    const { data: { session } } = await supabase.auth.getSession();
    console.log('Current session:', session);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center text-white mb-8">
          <h1 className="text-3xl font-bold mb-2">🔍 Authentication Debugger</h1>
          <p className="text-gray-300">Simple debugging tools for authentication issues</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              📋 Authentication State
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <strong>Loading:</strong> {loading ? 'Yes' : 'No'}
              </div>
              <div>
                <strong>User:</strong> {user ? 'Logged in' : 'Not logged in'}
              </div>
              {user && (
                <>
                  <div>
                    <strong>Email:</strong> {user.email}
                  </div>
                  <div>
                    <strong>ID:</strong> {user.id}
                  </div>
                </>
              )}
              <Button onClick={handleTestAuth} className="mt-4">
                Test Auth Session
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AuthDebug;
