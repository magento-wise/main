
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export const SmartQueueAutomation: React.FC = () => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white">Automation Rules</CardTitle>
        <CardDescription className="text-gray-300">
          Configure automatic priority adjustments and notifications
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          <div className="flex items-center justify-between p-4 bg-white/5 rounded">
            <div>
              <h4 className="text-white font-medium">Auto-prioritize High LTV Customers</h4>
              <p className="text-gray-300 text-sm">Automatically boost priority for customers with LTV greater than $500</p>
            </div>
            <input type="checkbox" className="w-4 h-4" defaultChecked />
          </div>

          <div className="flex items-center justify-between p-4 bg-white/5 rounded">
            <div>
              <h4 className="text-white font-medium">Queue Overflow Notifications</h4>
              <p className="text-gray-300 text-sm">Send alerts when queue exceeds 20 items</p>
            </div>
            <input type="checkbox" className="w-4 h-4" defaultChecked />
          </div>

          <div className="flex items-center justify-between p-4 bg-white/5 rounded">
            <div>
              <h4 className="text-white font-medium">Customer Wait Time Alerts</h4>
              <p className="text-gray-300 text-sm">Notify customers when wait time exceeds 2 hours</p>
            </div>
            <input type="checkbox" className="w-4 h-4" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
