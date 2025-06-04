
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Users } from 'lucide-react';

const UserManagement = () => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Users className="w-5 h-5 mr-2" />
          User Management
        </CardTitle>
        <CardDescription className="text-gray-300">
          Manage platform users and permissions
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-gray-300">
          User management features coming soon...
        </div>
      </CardContent>
    </Card>
  );
};

export default UserManagement;
