
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, UserCheck, Shield, Building } from 'lucide-react';

interface UserSummaryCardsProps {
  users: any[];
}

const UserSummaryCards: React.FC<UserSummaryCardsProps> = ({ users }) => {
  const totalUsers = users?.length || 0;
  const customerUsers = users?.filter(u => u.type === 'customer').length || 0;
  const profileOnlyUsers = users?.filter(u => u.type === 'profile').length || 0;
  const customerOnlyUsers = users?.filter(u => u.type === 'customer_only').length || 0;
  const usersWithCompany = users?.filter(u => u.company).length || 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-gray-300">Total Users</CardTitle>
          <Users className="h-4 w-4 text-blue-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">{totalUsers}</div>
          <p className="text-xs text-gray-400 mt-1">All registered users</p>
        </CardContent>
      </Card>

      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-gray-300">Customer Users</CardTitle>
          <Shield className="h-4 w-4 text-green-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">{customerUsers}</div>
          <p className="text-xs text-gray-400 mt-1">Users with customer data</p>
        </CardContent>
      </Card>

      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-gray-300">Profile Only</CardTitle>
          <UserCheck className="h-4 w-4 text-purple-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">{profileOnlyUsers}</div>
          <p className="text-xs text-gray-400 mt-1">Basic profiles only</p>
        </CardContent>
      </Card>

      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-gray-300">With Company</CardTitle>
          <Building className="h-4 w-4 text-orange-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">{usersWithCompany}</div>
          <p className="text-xs text-gray-400 mt-1">Business users</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default UserSummaryCards;
