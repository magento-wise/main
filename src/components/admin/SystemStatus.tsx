
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, Activity } from 'lucide-react';

const SystemStatus = () => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white">System Status</CardTitle>
        <CardDescription className="text-gray-300">
          Current system health and activity
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-gray-300">Automation Engine</span>
          <div className="flex items-center space-x-2">
            <CheckCircle className="h-4 w-4 text-green-400" />
            <span className="text-green-400">Active</span>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-gray-300">Content Processing</span>
          <div className="flex items-center space-x-2">
            <Activity className="h-4 w-4 text-blue-400" />
            <span className="text-blue-400">Running</span>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-gray-300">WordPress Publishing</span>
          <div className="flex items-center space-x-2">
            <CheckCircle className="h-4 w-4 text-green-400" />
            <span className="text-green-400">Online</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default SystemStatus;
