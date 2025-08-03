
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { AlertCircle } from 'lucide-react';

const DeveloperInfoBanner = () => {
  return (
    <Card className="bg-blue-500/10 border-blue-500/20">
      <CardContent className="p-4">
        <div className="flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-blue-400 mt-0.5" />
          <div>
            <p className="text-blue-300 text-sm">
              <strong>Developer Access:</strong> You can grant developer access to any user by their email address. 
              If they don't have an account yet, they can complete their registration after being added.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default DeveloperInfoBanner;
