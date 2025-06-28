
import AuthDebugger from '@/components/auth/AuthDebugger';
import { useAuthDebugger } from '@/hooks/useAuthDebugger';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const AuthDebug = () => {
  const { logs, clearLogs } = useAuthDebugger();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="text-center text-white mb-8">
          <h1 className="text-3xl font-bold mb-2">🔍 Authentication Debugger</h1>
          <p className="text-gray-300">Comprehensive debugging tools for authentication issues</p>
        </div>

        <AuthDebugger />

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                📋 Authentication Logs
                <Badge variant="outline">{logs.length} logs</Badge>
              </CardTitle>
              <Button onClick={clearLogs} variant="outline" size="sm">
                Clear Logs
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {logs.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No logs yet. Perform authentication actions to see logs.</p>
              ) : (
                logs.map((log, index) => (
                  <div key={index} className="border rounded p-3 text-sm">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant={
                        log.level === 'error' ? 'destructive' : 
                        log.level === 'warn' ? 'secondary' : 
                        'default'
                      }>
                        {log.level.toUpperCase()}
                      </Badge>
                      <span className="font-medium">{log.step}</span>
                      <span className="text-xs text-gray-500">{new Date(log.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <pre className="bg-gray-50 p-2 rounded text-xs overflow-auto">
                      {JSON.stringify({ data: log.data, error: log.error }, null, 2)}
                    </pre>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AuthDebug;
