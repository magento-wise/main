
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const CommunicationTools = () => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white">📧 Communication Tools</CardTitle>
        <CardDescription className="text-gray-300">
          Send notifications and communicate with clients
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Button className="bg-blue-600 hover:bg-blue-700 text-white">
            📧 Send Bulk Email
          </Button>
          <Button className="bg-purple-600 hover:bg-purple-700 text-white">
            📋 Create Announcement
          </Button>
          <Button className="bg-green-600 hover:bg-green-700 text-white">
            📊 Generate Report
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default CommunicationTools;
