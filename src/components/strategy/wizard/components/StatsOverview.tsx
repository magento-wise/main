
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { BarChart3, FileText, Target, TrendingUp } from 'lucide-react';

const StatsOverview: React.FC = () => {
  const statsData = [
    {
      title: "Total Templates",
      value: "12",
      icon: FileText,
      description: "Available content templates"
    },
    {
      title: "Active Structures", 
      value: "8",
      icon: Target,
      description: "Currently active structures"
    },
    {
      title: "Generated Content",
      value: "247",
      icon: BarChart3,
      description: "Total content pieces created"
    },
    {
      title: "Success Rate",
      value: "94%",
      icon: TrendingUp,
      description: "Content performance rate"
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      {statsData.map((stat, index) => (
        <Card key={index} className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-300">{stat.title}</p>
                <p className="text-2xl font-bold text-white">{stat.value}</p>
                <p className="text-xs text-gray-400">{stat.description}</p>
              </div>
              <stat.icon className="w-8 h-8 text-gray-400" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default StatsOverview;
