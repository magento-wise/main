
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TestTube } from 'lucide-react';
import { WordPressConnectionTester } from '../WordPressConnectionTester';

interface WordPressDiagnosticsCardProps {
  wordpress_url: string;
  wordpress_username: string;
  wordpress_password: string;
}

export const WordPressDiagnosticsCard: React.FC<WordPressDiagnosticsCardProps> = ({
  wordpress_url,
  wordpress_username,
  wordpress_password
}) => {
  const [showDiagnostics, setShowDiagnostics] = useState(false);

  const handleTestComplete = (success: boolean, details?: any) => {
    if (success) {
      console.log('WordPress connection test successful:', details);
    } else {
      console.error('WordPress connection test failed:', details);
    }
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <span>WordPress Connection Diagnostics</span>
          <Button
            onClick={() => setShowDiagnostics(!showDiagnostics)}
            variant="outline"
            size="sm"
            className="border-blue-500/20 text-blue-400 hover:bg-blue-500/10"
          >
            <TestTube className="w-4 h-4 mr-1" />
            {showDiagnostics ? 'Hide Diagnostics' : 'Test Connection'}
          </Button>
        </CardTitle>
        <CardDescription className="text-gray-300">
          Test your WordPress connection and troubleshoot any issues
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        {showDiagnostics && (
          <WordPressConnectionTester
            wordpressUrl={wordpress_url}
            username={wordpress_username}
            password={wordpress_password}
            onTestComplete={handleTestComplete}
          />
        )}
      </CardContent>
    </Card>
  );
};
