
import React from 'react';
import { useUserData } from './user-management/hooks/useUserData';
import { useUserActions } from './user-management/hooks/useUserActions';
import UserManagementHeader from './user-management/UserManagementHeader';
import SecurityBanner from './user-management/SecurityBanner';
import UserSummaryCards from './user-management/UserSummaryCards';
import UserTable from './user-management/UserTable';
import { Card, CardContent } from '@/components/ui/card';

const UserManagement = () => {
  const { data: users, isLoading, error, refetch } = useUserData();
  const { isRefreshing, handleSyncUsers, handleViewUser } = useUserActions(refetch);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-white">Loading users...</div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-red-400">Error loading users: {error.message}</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <SecurityBanner />
      
      <UserManagementHeader 
        onSyncUsers={handleSyncUsers}
        isRefreshing={isRefreshing}
      />

      <UserSummaryCards users={users || []} />

      <UserTable 
        users={users || []} 
        onViewUser={handleViewUser}
      />
    </div>
  );
};

export default UserManagement;
