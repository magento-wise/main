
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface PlanDistributionChartProps {
  planDistribution: any;
}

const PlanDistributionChart: React.FC<PlanDistributionChartProps> = ({ planDistribution }) => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white">📊 Plan Distribution & Revenue</CardTitle>
        <CardDescription className="text-gray-300">Active customer distribution by plan</CardDescription>
      </CardHeader>
      <CardContent>
        {planDistribution && planDistribution.length > 0 ? (
          <div className="grid grid-cols-2 gap-4">
            {planDistribution.map((plan: any) => (
              <div key={plan.name} className="p-3 bg-white/5 rounded-lg">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-white text-sm font-medium">{plan.name}</span>
                  <span className="text-gray-400 text-xs">{plan.value}%</span>
                </div>
                <div className="text-lg font-bold text-white">${plan.revenue}</div>
                <div className="text-xs text-gray-400">{plan.clients} clients</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-center h-[200px] text-gray-400">
            No plan distribution data available
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default PlanDistributionChart;
