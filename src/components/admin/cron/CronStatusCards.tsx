
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock, CheckCircle, AlertTriangle, ListOrdered } from 'lucide-react';
import { useCronStats } from '@/hooks/admin/useCronStats';

const CronStatusCards = () => {
  const { data: stats, isLoading } = useCronStats();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="bg-white/5 border-white/10 animate-pulse">
            <CardHeader className="pb-2">
              <div className="h-4 bg-white/10 rounded w-20"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-white/10 rounded w-12 mb-2"></div>
              <div className="h-3 bg-white/10 rounded w-24"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
      <Card className="bg-green-500/10 border-green-500/20">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-green-400">Active Jobs</CardTitle>
          <Clock className="h-4 w-4 text-green-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-400">{stats?.activeJobs || 0}</div>
          <p className="text-xs text-green-300">Currently running</p>
        </CardContent>
      </Card>

      <Card className="bg-blue-500/10 border-blue-500/20">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-blue-400">Completed Today</CardTitle>
          <CheckCircle className="h-4 w-4 text-blue-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-400">{stats?.completedToday || 0}</div>
          <p className="text-xs text-blue-300">Successful executions</p>
        </CardContent>
      </Card>

      <Card className="bg-yellow-500/10 border-yellow-500/20">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-yellow-400">Queue Items</CardTitle>
          <ListOrdered className="h-4 w-4 text-yellow-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-yellow-400">{stats?.queueItems || 0}</div>
          <p className="text-xs text-yellow-300">Waiting to process</p>
        </CardContent>
      </Card>

      <Card className="bg-red-500/10 border-red-500/20">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-red-400">Failed Jobs</CardTitle>
          <AlertTriangle className="h-4 w-4 text-red-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-red-400">{stats?.failedJobs || 0}</div>
          <p className="text-xs text-red-300">Needs attention</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default CronStatusCards;
