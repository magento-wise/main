
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Users, Mail, Calendar, CheckCircle, Building, Trash2, Activity, UserCheck } from 'lucide-react';

interface UserTableProps {
  users: any[];
  onViewUser: (user: any) => void;
  onViewWorkflow: (user: any) => void;
  onImpersonateUser: (user: any) => void;
  onDeleteUser: (user: any) => void;
}

const UserTable: React.FC<UserTableProps> = ({ users, onViewUser, onViewWorkflow, onImpersonateUser, onDeleteUser }) => {
  console.log('UserTable render - users count:', users?.length || 0);

  const getBadgeColor = (type: string) => {
    switch (type) {
      case 'customer':
        return 'bg-green-500/20 text-green-400';
      case 'profile':
        return 'bg-blue-500/20 text-blue-400';
      case 'profile_only':
        return 'bg-blue-500/20 text-blue-400';
      case 'customer_only':
        return 'bg-yellow-500/20 text-yellow-400';
      default:
        return 'bg-gray-500/20 text-gray-400';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'customer':
        return 'Customer';
      case 'profile':
        return 'Profile Only';
      case 'profile_only':
        return 'Profile Only';
      case 'customer_only':
        return 'Customer Data Only';
      default:
        return 'Unknown';
    }
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white">All Users</CardTitle>
        <CardDescription className="text-gray-300">
          All registered users from profiles and customers tables ({users?.length || 0} total)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                <th className="text-left py-3 px-4 text-gray-300 font-medium">User</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Email</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Type</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Company</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Status</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Created</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users && users.length > 0 ? users.map((user) => (
                <tr key={user.id} className="border-b border-white/5 hover:bg-white/5">
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-3">
                      {user.avatar_url ? (
                        <img 
                          src={user.avatar_url} 
                          alt={user.full_name || 'User'} 
                          className="w-8 h-8 rounded-full"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center">
                          <Users className="w-4 h-4 text-purple-400" />
                        </div>
                      )}
                      <div>
                        <div className="text-white font-medium">
                          {user.full_name || user.username || 'Unknown User'}
                        </div>
                        <div className="text-gray-400 text-sm">
                          ID: {user.id.slice(0, 8)}...
                        </div>
                      </div>
                    </div>
                  </td>
                   <td className="py-3 px-4">
                     <div className="flex items-center space-x-2">
                       <Mail className="w-4 h-4 text-gray-400" />
                       <span className={`text-sm ${user.email ? 'text-white' : 'text-gray-500 italic'}`}>
                         {user.email || 'Email not available'}
                       </span>
                     </div>
                   </td>
                  <td className="py-3 px-4">
                    <Badge className={getBadgeColor(user.type)}>
                      {getTypeLabel(user.type)}
                    </Badge>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-2">
                      {user.company && <Building className="w-4 h-4 text-gray-400" />}
                      <span className="text-white text-sm">
                        {user.company || 'N/A'}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="w-4 h-4 text-green-400" />
                      <span className="text-gray-400 text-sm">
                        Registered
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-400 text-sm">
                        {user.created_at ? new Date(user.created_at).toLocaleDateString() : 'Unknown'}
                      </span>
                    </div>
                  </td>
                    <td className="py-3 px-4">
                      <div className="flex space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="bg-blue-500/10 border-blue-500/20 text-blue-400 hover:bg-blue-500/20"
                          onClick={() => onViewWorkflow(user)}
                        >
                          <Activity className="w-4 h-4 mr-1" />
                          Workflow
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="bg-purple-500/10 border-purple-500/20 text-purple-400 hover:bg-purple-500/20"
                          onClick={() => onImpersonateUser(user)}
                        >
                          <UserCheck className="w-4 h-4 mr-1" />
                          Impersonate
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                          onClick={() => window.open('https://supabase.com/dashboard/project/34d8a2b9-3de9-4b29-818e-992520375927/auth/users', '_blank')}
                        >
                          View Details
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20"
                          onClick={() => onDeleteUser(user)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-400">
                    No users found in the system
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
};

export default UserTable;
