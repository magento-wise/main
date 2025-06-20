
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Eye, Users, FileText, Palette, User } from 'lucide-react';
import { usePromptCenterData } from './hooks/usePromptCenterData';
import UserPromptModal from './UserPromptModal';

const PromptCenterContent = () => {
  const { data: users, isLoading, error } = usePromptCenterData();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [modalTab, setModalTab] = useState<'article' | 'visual'>('article');

  const filteredUsers = users?.filter(user => 
    user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.company?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.username?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const openModal = (user: any, tab: 'article' | 'visual') => {
    setSelectedUser(user);
    setModalTab(tab);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-white">Loading prompt data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-red-400">Error loading prompt data: {error.message}</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">Total Users</CardTitle>
            <Users className="h-4 w-4 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{users?.length || 0}</div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">With Customer Data</CardTitle>
            <User className="h-4 w-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {users?.filter(u => u.hasCustomerData).length || 0}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">With Strategy</CardTitle>
            <FileText className="h-4 w-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {users?.filter(u => u.strategy_settings).length || 0}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">With Website Data</CardTitle>
            <Eye className="h-4 w-4 text-purple-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {users?.filter(u => u.website_analysis_data && Object.keys(u.website_analysis_data).length > 0).length || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
        <Input
          placeholder="Search users by email, name, username, or company..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 bg-white/10 border-white/20 text-white placeholder-gray-400"
        />
      </div>

      {/* Users List */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">User Prompts</CardTitle>
          <CardDescription className="text-gray-300">
            All users with their personalized article writing and visual design prompts ({filteredUsers.length} users)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredUsers.map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10 hover:bg-white/10 transition-colors"
              >
                <div className="flex-1">
                  <div className="flex items-center space-x-3">
                    {user.avatar_url ? (
                      <img 
                        src={user.avatar_url} 
                        alt={user.full_name || user.username || 'User'} 
                        className="w-10 h-10 rounded-full"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center">
                        <User className="w-5 h-5 text-purple-400" />
                      </div>
                    )}
                    <div>
                      <h3 className="text-white font-medium">
                        {user.full_name || user.username || user.email}
                      </h3>
                      <p className="text-gray-400 text-sm">{user.email}</p>
                      {user.company && (
                        <p className="text-gray-500 text-xs">{user.company}</p>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2 mt-2">
                    {user.hasProfileData && (
                      <Badge className="bg-blue-500/20 text-blue-400">
                        Profile
                      </Badge>
                    )}
                    {user.hasCustomerData && (
                      <Badge className="bg-green-500/20 text-green-400">
                        Customer
                      </Badge>
                    )}
                    {user.strategy_settings && (
                      <Badge className="bg-purple-500/20 text-purple-400">
                        Has Strategy
                      </Badge>
                    )}
                    {user.website_analysis_data && Object.keys(user.website_analysis_data).length > 0 && (
                      <Badge className="bg-orange-500/20 text-orange-400">
                        Website Analyzed
                      </Badge>
                    )}
                    {user.wordpress_url && (
                      <Badge className="bg-indigo-500/20 text-indigo-400">
                        WordPress Connected
                      </Badge>
                    )}
                    {user.automation_status === 'active' && (
                      <Badge className="bg-emerald-500/20 text-emerald-400">
                        Active
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                    onClick={() => openModal(user, 'article')}
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    View Prompt
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="bg-purple-500/20 border-purple-400/20 text-purple-300 hover:bg-purple-500/30"
                    onClick={() => openModal(user, 'visual')}
                  >
                    <Palette className="h-4 w-4 mr-2" />
                    View Visual Prompt
                  </Button>
                </div>
              </div>
            ))}

            {filteredUsers.length === 0 && (
              <div className="text-center py-8 text-gray-400">
                {searchTerm ? 'No users found matching your search.' : 'No users found in the system.'}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* User Prompt Modal */}
      {selectedUser && (
        <UserPromptModal
          user={selectedUser}
          isOpen={!!selectedUser}
          onClose={() => setSelectedUser(null)}
          initialTab={modalTab}
        />
      )}
    </div>
  );
};

export default PromptCenterContent;
