import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Shield, ShieldOff, Database, TestTube } from 'lucide-react';
import { showSuccessToast, showErrorToast } from '@/utils/toastUtils';

interface RLSStatus {
  global_rls_enabled: boolean;
  table_status: Array<{
    table_name: string;
    rls_enabled: boolean;
    policy_count: number;
  }>;
}

interface TestResults {
  [key: string]: {
    accessible: boolean;
    error: string | null;
    count: number;
  };
}

export default function RLSToggle() {
  const [status, setStatus] = useState<RLSStatus | null>(null);
  const [testResults, setTestResults] = useState<TestResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/rls-toggle/status');
      const data = await response.json();
      
      if (data.success) {
        setStatus(data);
      } else {
        showErrorToast('Failed to fetch RLS status', data.error);
      }
    } catch (error) {
      showErrorToast('Error fetching RLS status', error.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleRLS = async (enable: boolean) => {
    setActionLoading(enable ? 'enable' : 'disable');
    try {
      const response = await fetch(`/api/rls-toggle/${enable ? 'enable' : 'disable'}`, {
        method: 'POST'
      });
      const data = await response.json();
      
      if (data.success) {
        showSuccessToast(
          `RLS ${enable ? 'enabled' : 'disabled'} successfully`,
          data.message
        );
        await fetchStatus(); // Refresh status
      } else {
        showErrorToast(`Failed to ${enable ? 'enable' : 'disable'} RLS`, data.error);
      }
    } catch (error) {
      showErrorToast(`Error ${enable ? 'enabling' : 'disabling'} RLS`, error.message);
    } finally {
      setActionLoading(null);
    }
  };

  const runTest = async () => {
    setActionLoading('test');
    try {
      const response = await fetch('/api/rls-toggle/test');
      const data = await response.json();
      
      if (data.success) {
        setTestResults(data.results);
        showSuccessToast('Database access test completed', data.message);
      } else {
        showErrorToast('Test failed', data.error);
      }
    } catch (error) {
      showErrorToast('Error running test', error.message);
    } finally {
      setActionLoading(null);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const getAccessibilityColor = (accessible: boolean) => {
    return accessible ? 'text-green-600' : 'text-red-600';
  };

  const getAccessibilityIcon = (accessible: boolean) => {
    return accessible ? '✅' : '❌';
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            RLS Toggle System
          </CardTitle>
          <CardDescription>
            Toggle Row Level Security globally for testing and debugging purposes
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Current Status */}
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium">Current Status</h3>
              <p className="text-sm text-muted-foreground">
                {loading ? 'Loading...' : status?.global_rls_enabled ? 'RLS is enabled' : 'RLS is disabled'}
              </p>
            </div>
            <Badge variant={status?.global_rls_enabled ? 'default' : 'secondary'}>
              {status?.global_rls_enabled ? 'ENABLED' : 'DISABLED'}
            </Badge>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button
              onClick={() => toggleRLS(false)}
              disabled={actionLoading !== null}
              variant="destructive"
              className="flex items-center gap-2"
            >
              {actionLoading === 'disable' && <Loader2 className="w-4 h-4 animate-spin" />}
              <ShieldOff className="w-4 h-4" />
              Disable RLS
            </Button>
            
            <Button
              onClick={() => toggleRLS(true)}
              disabled={actionLoading !== null}
              variant="default"
              className="flex items-center gap-2"
            >
              {actionLoading === 'enable' && <Loader2 className="w-4 h-4 animate-spin" />}
              <Shield className="w-4 h-4" />
              Enable RLS
            </Button>
            
            <Button
              onClick={runTest}
              disabled={actionLoading !== null}
              variant="outline"
              className="flex items-center gap-2"
            >
              {actionLoading === 'test' && <Loader2 className="w-4 h-4 animate-spin" />}
              <TestTube className="w-4 h-4" />
              Test Access
            </Button>
            
            <Button
              onClick={fetchStatus}
              disabled={loading}
              variant="outline"
              size="sm"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Refresh
            </Button>
          </div>

          {/* Warning */}
          <Alert>
            <AlertDescription>
              <strong>⚠️ Warning:</strong> Disabling RLS removes all security restrictions. 
              Only use this for testing and debugging. Re-enable RLS before going to production.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      {/* Table Status */}
      {status?.table_status && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5" />
              Table RLS Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {status.table_status.map((table) => (
                <div key={table.table_name} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium text-sm">{table.table_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {table.policy_count} policies
                    </p>
                  </div>
                  <Badge variant={table.rls_enabled ? 'default' : 'secondary'} className="text-xs">
                    {table.rls_enabled ? 'ON' : 'OFF'}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Test Results */}
      {testResults && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TestTube className="w-5 h-5" />
              Database Access Test Results
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(testResults).map(([table, result]) => (
                <div key={table} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium text-sm">{table}</p>
                    {result.error && (
                      <p className="text-xs text-red-600">{result.error}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm ${getAccessibilityColor(result.accessible)}`}>
                      {getAccessibilityIcon(result.accessible)} {result.accessible ? 'Accessible' : 'Blocked'}
                    </span>
                    <Badge variant="outline" className="text-xs">
                      {result.count} rows
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
