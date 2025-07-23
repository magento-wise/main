import React from 'react';
import { Card, CardContent } from '@/components/ui/card';

interface MetricBoxProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color: 'green' | 'blue' | 'pink' | 'orange';
}

const colorClasses = {
  green: 'text-green-400',
  blue: 'text-blue-400', 
  pink: 'text-pink-400',
  orange: 'text-orange-400'
};

export const MetricBox: React.FC<MetricBoxProps> = ({ title, value, icon, color }) => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-400">{title}</p>
            <p className="text-2xl font-bold text-white">{value}</p>
          </div>
          <div className={`w-8 h-8 ${colorClasses[color]}`}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};