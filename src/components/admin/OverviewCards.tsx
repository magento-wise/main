
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Clock, FileText, TrendingUp } from 'lucide-react';

interface Metrics {
  totalClients: number;
  pendingContent: number;
  processingContent: number;
  thisMonthPosts: number;
}

interface OverviewCardsProps {
  metrics?: Metrics;
}

const OverviewCards: React.FC<OverviewCardsProps> = ({ metrics }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-gray-300">Total Clients</CardTitle>
          <Users className="h-4 w-4 text-blue-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">{metrics?.totalClients || 0}</div>
          <p className="text-xs text-gray-400">
            Active subscriptions
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-gray-300">Content Queue</CardTitle>
          <Clock className="h-4 w-4 text-orange-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">{metrics?.pendingContent || 0}</div>
          <p className="text-xs text-gray-400">
            {metrics?.processingContent || 0} processing
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-gray-300">This Month</CardTitle>
          <FileText className="h-4 w-4 text-green-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">{metrics?.thisMonthPosts || 0}</div>
          <p className="text-xs text-gray-400">
            Articles published
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-gray-300">Total Revenue</CardTitle>
          <TrendingUp className="h-4 w-4 text-purple-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">$2,840</div>
          <p className="text-xs text-gray-400">
            Monthly recurring
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default OverviewCards;
