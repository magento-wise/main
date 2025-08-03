
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Shield } from 'lucide-react';

const SecurityBanner: React.FC = () => {
  return (
    <Card className="bg-yellow-500/10 border-yellow-500/20">
      <CardContent className="flex items-center space-x-3 py-4">
        <Shield className="h-5 w-5 text-yellow-400" />
        <div>
          <p className="text-yellow-400 font-medium">Security Enhanced</p>
          <p className="text-yellow-300 text-sm">All user data access is logged and monitored</p>
        </div>
      </CardContent>
    </Card>
  );
};

export default SecurityBanner;
