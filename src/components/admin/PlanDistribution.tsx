
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface PlanDistributionProps {
  clientsByPlan?: Record<string, number>;
}

const PlanDistribution: React.FC<PlanDistributionProps> = ({ clientsByPlan }) => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white">Plan Distribution</CardTitle>
        <CardDescription className="text-gray-300">
          Client breakdown by subscription tier
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {Object.entries(clientsByPlan || {}).map(([plan, count]) => (
          <div key={plan} className="flex justify-between items-center">
            <span className="text-gray-300">{plan}</span>
            <Badge variant="secondary" className="bg-blue-500/20 text-blue-400">
              {count}
            </Badge>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

export default PlanDistribution;
