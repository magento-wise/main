import React, { useState } from 'react';
import { useOwnerAccess } from '@/hooks/useOwnerAccess';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const OwnerAccessTest: React.FC = () => {
  const { user } = useAuth();
  const { isOwner, loading, refreshOwnerAccess } = useOwnerAccess();
  const [testResult, setTestResult] = useState<string>('');

  const testOwnerAccess = async () => {
    setTestResult('Testing...');
    try {
      await refreshOwnerAccess();
      setTestResult(`Owner access test complete. Result: ${isOwner ? 'GRANTED' : 'DENIED'}`);
    } catch (error) {
      setTestResult(`Error: ${error}`);
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Owner Access Test</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p><strong>User:</strong> {user?.email}</p>
          <p><strong>User ID:</strong> {user?.id}</p>
          <p><strong>Loading:</strong> {loading ? 'Yes' : 'No'}</p>
          <p><strong>Is Owner:</strong> {isOwner ? '✅ YES' : '❌ NO'}</p>
        </div>
        
        <Button onClick={testOwnerAccess} disabled={loading}>
          Test Owner Access
        </Button>
        
        {testResult && (
          <div className="p-2 bg-gray-100 rounded">
            <p className="text-sm">{testResult}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
