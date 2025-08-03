
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Settings } from 'lucide-react';

const SettingsManagement = () => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Settings className="w-5 h-5 mr-2" />
          Settings Management
        </CardTitle>
        <CardDescription className="text-gray-300">
          Configure system settings and preferences
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-gray-300">
          Settings management features coming soon...
        </div>
      </CardContent>
    </Card>
  );
};

export default SettingsManagement;
