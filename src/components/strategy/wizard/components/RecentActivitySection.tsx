
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock, CheckCircle } from 'lucide-react';

const RecentActivitySection: React.FC = () => {
  const recentActivity = [
    {
      action: "Created new template",
      template: "How-to Guide",
      time: "2 hours ago"
    },
    {
      action: "Generated content",
      template: "Product Review",
      time: "4 hours ago"
    },
    {
      action: "Updated structure",
      template: "Blog Post",
      time: "1 day ago"
    }
  ];

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Clock className="w-5 h-5 mr-2" />
          Recent Activity
        </CardTitle>
        <CardDescription className="text-gray-300">
          Latest actions and updates
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {recentActivity.map((activity, index) => (
          <div key={index} className="flex items-center space-x-3 p-3 bg-white/5 rounded-lg border border-white/10">
            <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-white text-sm">{activity.action}</p>
              <p className="text-gray-300 text-xs">{activity.template}</p>
            </div>
            <span className="text-xs text-gray-400">{activity.time}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

export default RecentActivitySection;
