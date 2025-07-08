
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle } from 'lucide-react';

const SystemStatusBanner = () => {
  return (
    <Card className="bg-slate-800/90 border-green-500/30 shadow-lg">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <CheckCircle className="h-5 w-5 text-green-400" />
            <span className="text-green-400 font-medium">All Systems Operational</span>
            <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
              99.8% uptime
            </Badge>
          </div>
          <div className="text-green-300 text-sm">Last updated: just now</div>
        </div>
      </CardContent>
    </Card>
  );
};

export default SystemStatusBanner;
