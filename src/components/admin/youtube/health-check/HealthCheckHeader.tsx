
import React from 'react';
import { CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Settings, RefreshCw } from 'lucide-react';

interface HealthCheckHeaderProps {
  issuesCount: number;
  loading: boolean;
  onRefresh: () => void;
}

const HealthCheckHeader: React.FC<HealthCheckHeaderProps> = ({ 
  issuesCount, 
  loading, 
  onRefresh 
}) => {
  return (
    <CardHeader>
      <div className="flex items-center justify-between">
        <CardTitle className="text-white flex items-center">
          <Settings className="w-5 h-5 mr-2" />
          Channel Health Check
          {issuesCount > 0 && (
            <Badge variant="destructive" className="ml-2">
              {issuesCount} issue{issuesCount !== 1 ? 's' : ''}
            </Badge>
          )}
        </CardTitle>
        <Button
          onClick={onRefresh}
          size="sm"
          variant="outline"
          className="bg-white/10 border-white/20 text-white hover:bg-white/20"
          disabled={loading}
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Check Health
        </Button>
      </div>
    </CardHeader>
  );
};

export default HealthCheckHeader;
