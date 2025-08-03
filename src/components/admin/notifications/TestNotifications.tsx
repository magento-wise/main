
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const TestNotifications = () => {
  return (
    <Card className="bg-yellow-500/10 border-yellow-500/20">
      <CardHeader>
        <CardTitle className="text-yellow-400">🧪 Test Notifications</CardTitle>
        <CardDescription className="text-yellow-300">
          Test your notification settings to ensure they're working correctly
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex space-x-4">
          <Button variant="outline" className="bg-yellow-500/20 border-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30">
            Test Email Alert
          </Button>
          <Button variant="outline" className="bg-yellow-500/20 border-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30">
            Test SMS Alert
          </Button>
          <Button variant="outline" className="bg-yellow-500/20 border-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30">
            Test Weekly Report
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default TestNotifications;
