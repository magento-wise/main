
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { AlertCircle } from 'lucide-react';

const DeveloperInfoBanner = () => {
  return (
    <Card className="bg-orange-500/10 border-orange-500/20">
      <CardContent className="p-4">
        <div className="flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-orange-400 mt-0.5" />
          <div>
            <p className="text-orange-300 text-sm">
              <strong>Important:</strong> You can only grant developer access to users who are registered as customers in the system. 
              If the user has an account but isn't a customer, they need to complete the customer registration process first.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default DeveloperInfoBanner;
