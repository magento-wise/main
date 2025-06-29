
import React from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';

interface UserManagementHeaderProps {
  onSyncUsers: () => void;
  isRefreshing: boolean;
}

const UserManagementHeader: React.FC<UserManagementHeaderProps> = ({ 
  onSyncUsers, 
  isRefreshing 
}) => {
  return (
    <div className="flex justify-between items-center">
      <div>
        <h2 className="text-2xl font-bold text-white mb-2">User Management</h2>
        <p className="text-gray-300">Manage platform users and their access</p>
      </div>
      <Button
        onClick={onSyncUsers}
        disabled={isRefreshing}
        className="bg-purple-600 hover:bg-purple-700 text-white"
      >
        <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
        Sync Users
      </Button>
    </div>
  );
};

export default UserManagementHeader;
