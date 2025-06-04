
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Zap } from 'lucide-react';
import { Customer } from '@/types/customer';

interface AutomationStatusBannerProps {
  customer: Customer;
  isSyncing: boolean;
  onSync: () => void;
}

const AutomationStatusBanner: React.FC<AutomationStatusBannerProps> = ({ 
  customer, 
  isSyncing, 
  onSync 
}) => {
  if (!customer.activepieces_workflow_id) {
    return null;
  }

  return (
    <Card className="bg-blue-500/10 backdrop-blur-md border-blue-500/20">
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Zap className="w-5 h-5 text-blue-400" />
            <div>
              <h3 className="text-white font-medium">Automation Connected</h3>
              <p className="text-blue-300 text-sm">
                Changes will automatically update your content generation workflow
              </p>
            </div>
          </div>
          <Button
            onClick={onSync}
            disabled={isSyncing}
            size="sm"
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isSyncing ? 'Syncing...' : 'Sync Now'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default AutomationStatusBanner;
