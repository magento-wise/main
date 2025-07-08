
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface RevenueChartProps {
  revenueData: any;
}

const RevenueChart: React.FC<RevenueChartProps> = ({ revenueData }) => {
  return (
    <Card className="bg-slate-800/90 backdrop-blur-md border-slate-700/50 shadow-lg">
      <CardHeader>
        <CardTitle className="text-white">📈 Revenue & Client Growth</CardTitle>
        <CardDescription className="text-slate-300">Historical growth data</CardDescription>
      </CardHeader>
      <CardContent>
        {revenueData && revenueData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="month" stroke="#9CA3AF" />
              <YAxis yAxisId="revenue" orientation="left" stroke="#9CA3AF" />
              <YAxis yAxisId="clients" orientation="right" stroke="#9CA3AF" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1F2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px'
                }}
              />
              <Line yAxisId="revenue" type="monotone" dataKey="revenue" stroke="#10B981" strokeWidth={2} name="Revenue ($)" />
              <Line yAxisId="clients" type="monotone" dataKey="clients" stroke="#3B82F6" strokeWidth={2} name="Clients" />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center h-[300px] text-slate-400">
            No revenue data available yet
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default RevenueChart;
