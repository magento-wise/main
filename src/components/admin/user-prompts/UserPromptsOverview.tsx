import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, FileText, Activity, BarChart3 } from 'lucide-react';

interface UserPromptsOverviewProps {
  stats: {
    totalUsersWithCustomPrompts: number;
    totalUsers: number;
    mostActiveEditor: string | null;
    recentModifications: number;
    defaultPromptUsage: number;
  };
}

const UserPromptsOverview: React.FC<UserPromptsOverviewProps> = ({ stats }) => {
  const customPromptPercentage = stats.totalUsers > 0 
    ? Math.round((stats.totalUsersWithCustomPrompts / stats.totalUsers) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white mb-2">Custom User Prompts</h2>
        <p className="text-gray-300">Manage and monitor user prompt customizations across the platform</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">
              Users with Custom Prompts
            </CardTitle>
            <Users className="h-4 w-4 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {stats.totalUsersWithCustomPrompts}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="outline" className="text-blue-400 border-blue-400/50">
                {customPromptPercentage}% of total
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">
              Most Active Editor
            </CardTitle>
            <Activity className="h-4 w-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold text-white truncate">
              {stats.mostActiveEditor || 'No activity'}
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Recent prompt modifications
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">
              Recent Modifications
            </CardTitle>
            <FileText className="h-4 w-4 text-orange-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {stats.recentModifications}
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Last 7 days
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">
              Default Prompt Usage
            </CardTitle>
            <BarChart3 className="h-4 w-4 text-purple-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {stats.defaultPromptUsage}%
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Using platform defaults
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default UserPromptsOverview;