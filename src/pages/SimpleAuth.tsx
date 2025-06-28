
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import SimpleAuthButton from '@/components/SimpleAuthButton';
import { useAuth } from '@/hooks/useAuth';

const SimpleAuth = () => {
  const { user, loading } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle>Authentication Test</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <SimpleAuthButton />
          
          <div className="border-t pt-4">
            <h3 className="font-medium mb-2">Auth State:</h3>
            <div className="text-sm space-y-1">
              <p>Loading: {loading ? 'Yes' : 'No'}</p>
              <p>User: {user ? 'Logged in' : 'Not logged in'}</p>
              {user && (
                <>
                  <p>Email: {user.email}</p>
                  <p>ID: {user.id}</p>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SimpleAuth;
