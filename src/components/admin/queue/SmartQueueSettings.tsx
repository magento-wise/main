
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export const SmartQueueSettings: React.FC = () => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white">Queue Configuration</CardTitle>
        <CardDescription className="text-gray-300">
          Configure priority calculation and processing settings
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          <div>
            <h4 className="text-white font-medium mb-2">Priority Weights</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-gray-300 text-sm">Plan Tier Weight</label>
                <input
                  type="number"
                  className="w-full mt-1 px-3 py-2 bg-white/10 border border-white/20 rounded text-white"
                  defaultValue="1.0"
                />
              </div>
              <div>
                <label className="text-gray-300 text-sm">LTV Weight</label>
                <input
                  type="number"
                  className="w-full mt-1 px-3 py-2 bg-white/10 border border-white/20 rounded text-white"
                  defaultValue="0.5"
                />
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-white font-medium mb-2">Processing Limits</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-gray-300 text-sm">Max Concurrent Jobs</label>
                <input
                  type="number"
                  className="w-full mt-1 px-3 py-2 bg-white/10 border border-white/20 rounded text-white"
                  defaultValue="5"
                />
              </div>
              <div>
                <label className="text-gray-300 text-sm">Priority Recalc Interval (min)</label>
                <input
                  type="number"
                  className="w-full mt-1 px-3 py-2 bg-white/10 border border-white/20 rounded text-white"
                  defaultValue="30"
                />
              </div>
            </div>
          </div>

          <Button className="bg-purple-600 hover:bg-purple-700">
            Save Configuration
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
