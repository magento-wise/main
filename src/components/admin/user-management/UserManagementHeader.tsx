
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RefreshCw, Users, Shield } from 'lucide-react';

interface UserManagementHeaderProps {
  onSyncUsers: () => void;
  isRefreshing: boolean;
}

const UserManagementHeader: React.FC<UserManagementHeaderProps> = ({ 
  onSyncUsers, 
  isRefreshing 
}) => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-purple-500/20 rounded-lg">
              <Users className="w-6 h-6 text-purple-400" />
            </div>
            <div>
              <CardTitle className="text-white">User Management</CardTitle>
              <CardDescription className="text-gray-300">
                Monitor and manage all system users
              </CardDescription>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            <Button
              onClick={onSyncUsers}
              disabled={isRefreshing}
              size="sm"
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Refreshing...' : 'Force Refresh'}
            </Button>
          </div>
        </div>
      </CardHeader>
    </Card>
  );
};

export default UserManagementHeader;
