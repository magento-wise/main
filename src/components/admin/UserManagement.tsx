
import React from 'react';
import { useUserData } from './user-management/hooks/useUserData';
import { useUserActions } from './user-management/hooks/useUserActions';
import UserManagementHeader from './user-management/UserManagementHeader';
import SecurityBanner from './user-management/SecurityBanner';
import UserSummaryCards from './user-management/UserSummaryCards';
import UserTable from './user-management/UserTable';
import UserPromptsManagement from './user-prompts/UserPromptsManagement';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, MessageSquare } from 'lucide-react';

const UserManagement = () => {
  const { data: users, isLoading, error, refetch } = useUserData();
  const { isRefreshing, handleSyncUsers, handleViewUser, handleViewWorkflow, handleImpersonateUser, handleDeleteUser } = useUserActions(refetch);

  console.log('UserManagement render - users:', users?.length || 0, users);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-white">Loading users...</div>
      </div>
    );
  }

  if (error) {
    console.error('UserManagement error:', error);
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

      <Tabs defaultValue="users" className="w-full">
        <TabsList className="grid w-full grid-cols-2 bg-white/10 backdrop-blur-md">
          <TabsTrigger value="users" className="data-[state=active]:bg-white/20 text-white">
            <Users className="w-4 h-4 mr-2" />
            User Management
          </TabsTrigger>
          <TabsTrigger value="prompts" className="data-[state=active]:bg-white/20 text-white">
            <MessageSquare className="w-4 h-4 mr-2" />
            User Prompts
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="space-y-6">
          <UserSummaryCards users={users || []} />
          <UserTable 
            users={users || []} 
            onViewUser={handleViewUser}
            onViewWorkflow={handleViewWorkflow}
            onImpersonateUser={handleImpersonateUser}
            onDeleteUser={handleDeleteUser}
          />
        </TabsContent>

        <TabsContent value="prompts">
          <UserPromptsManagement />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default UserManagement;
