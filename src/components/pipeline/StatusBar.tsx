
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Settings } from 'lucide-react';

const StatusBar = () => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10 fixed bottom-4 left-4 right-4 mx-auto max-w-6xl">
      <CardContent className="p-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-6 text-sm text-gray-300">
            <span>Pipeline Status: <span className="text-green-400">Healthy</span></span>
            <span>Processing: <span className="text-blue-400">3 items</span></span>
            <span>Queue: <span className="text-purple-400">12 pending</span></span>
          </div>
          <div className="flex items-center space-x-2">
            <Button size="sm" variant="outline" className="border-white/20 text-white hover:bg-white/10">
              <Settings className="w-4 h-4 mr-2" />
              Pipeline Settings
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default StatusBar;
