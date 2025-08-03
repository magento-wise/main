
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, Users, FileText, Activity } from 'lucide-react';

interface KPICardsProps {
  dashboardData: any;
}

const KPICards: React.FC<KPICardsProps> = ({ dashboardData }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <Card className="bg-slate-800/90 backdrop-blur-md border-slate-700/50 shadow-lg">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-slate-100">💰 Monthly Recurring Revenue</CardTitle>
          <DollarSign className="h-4 w-4 text-green-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">${dashboardData?.mrr.toLocaleString() || 0}</div>
          <p className="text-xs text-slate-300 mt-1">
            From {dashboardData?.activeClients || 0} active customers
          </p>
        </CardContent>
      </Card>

      <Card className="bg-slate-800/90 backdrop-blur-md border-slate-700/50 shadow-lg">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-slate-100">👥 Active Clients</CardTitle>
          <Users className="h-4 w-4 text-blue-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">{dashboardData?.activeClients || 0}</div>
          <p className="text-xs text-slate-300 mt-1">
            Total customers: {dashboardData?.customers?.length || 0}
          </p>
        </CardContent>
      </Card>

      <Card className="bg-slate-800/90 backdrop-blur-md border-slate-700/50 shadow-lg">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-slate-100">📝 Articles This Month</CardTitle>
          <FileText className="h-4 w-4 text-purple-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">{dashboardData?.articlesGenerated || 0}</div>
          <p className="text-xs text-purple-300">{dashboardData?.capacityUsed || 0}% of capacity used</p>
        </CardContent>
      </Card>

      <Card className="bg-slate-800/90 backdrop-blur-md border-slate-700/50 shadow-lg">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-slate-100">⚡ Queue Status</CardTitle>
          <Activity className="h-4 w-4 text-green-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">{dashboardData?.pendingItems || 0}</div>
          <p className="text-xs text-green-300">Pending items</p>
          <div className="text-xs text-slate-300 mt-1">
            Processed: {dashboardData?.processedItems || 0}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default KPICards;
