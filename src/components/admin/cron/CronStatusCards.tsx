
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock, CheckCircle, AlertTriangle, ListOrdered } from 'lucide-react';

const CronStatusCards = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
      <Card className="bg-green-500/10 border-green-500/20">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-green-400">Active Jobs</CardTitle>
          <Clock className="h-4 w-4 text-green-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-400">3</div>
          <p className="text-xs text-green-300">Currently running</p>
        </CardContent>
      </Card>

      <Card className="bg-blue-500/10 border-blue-500/20">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-blue-400">Completed Today</CardTitle>
          <CheckCircle className="h-4 w-4 text-blue-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-400">12</div>
          <p className="text-xs text-blue-300">Successful executions</p>
        </CardContent>
      </Card>

      <Card className="bg-yellow-500/10 border-yellow-500/20">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-yellow-400">Queue Items</CardTitle>
          <ListOrdered className="h-4 w-4 text-yellow-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-yellow-400">8</div>
          <p className="text-xs text-yellow-300">Waiting to process</p>
        </CardContent>
      </Card>

      <Card className="bg-red-500/10 border-red-500/20">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-red-400">Failed Jobs</CardTitle>
          <AlertTriangle className="h-4 w-4 text-red-400" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-red-400">1</div>
          <p className="text-xs text-red-300">Needs attention</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default CronStatusCards;
