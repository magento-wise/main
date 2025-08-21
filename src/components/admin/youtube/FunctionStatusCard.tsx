import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  CheckCircle, 
  AlertTriangle, 
  Loader2, 
  Play,
  Clock,
  RefreshCw
} from 'lucide-react';

interface FunctionStatus {
  name: string;
  status: 'deployed' | 'error' | 'checking';
  lastChecked: string;
  url: string;
}

const FunctionStatusCard: React.FC = () => {
  const [functions, setFunctions] = useState<FunctionStatus[]>([
    {
      name: 'youtube-monitor',
      status: 'checking',
      lastChecked: new Date().toISOString(),
      url: 'https://vlqrmcmgcspcpwubvhwi.supabase.co/functions/v1/youtube-monitor'
    },
    {
      name: 'schedule-youtube-monitor',
      status: 'checking',
      lastChecked: new Date().toISOString(),
      url: 'https://vlqrmcmgcspcpwubvhwi.supabase.co/functions/v1/schedule-youtube-monitor'
    }
  ]);
  const [isChecking, setIsChecking] = useState(false);

  const checkFunctionStatus = async (functionName: string, url: string) => {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ test: true })
      });

      return response.status === 401 ? 'deployed' : 'error';
    } catch (error) {
      return 'error';
    }
  };

  const checkAllFunctions = async () => {
    setIsChecking(true);
    
    const updatedFunctions = await Promise.all(
      functions.map(async (func) => {
        const status = await checkFunctionStatus(func.name, func.url);
        return {
          ...func,
          status: status as 'deployed' | 'error' | 'checking',
          lastChecked: new Date().toISOString()
        };
      })
    );

    setFunctions(updatedFunctions);
    setIsChecking(false);
  };

  useEffect(() => {
    checkAllFunctions();
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'deployed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'error':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'checking':
        return <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'deployed':
        return <Badge className="bg-green-100 text-green-800 border-green-200">Deployed</Badge>;
      case 'error':
        return <Badge className="bg-red-100 text-red-800 border-red-200">Error</Badge>;
      case 'checking':
        return <Badge className="bg-blue-100 text-blue-800 border-blue-200">Checking</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800 border-gray-200">Unknown</Badge>;
    }
  };

  const deployedCount = functions.filter(f => f.status === 'deployed').length;
  const totalCount = functions.length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Play className="h-5 w-5" />
          Deployed Functions Status
          <Badge variant="outline" className="ml-auto">
            {deployedCount}/{totalCount} Deployed
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          {functions.map((func) => (
            <div key={func.name} className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-3">
                {getStatusIcon(func.status)}
                <div>
                  <div className="font-medium">{func.name}</div>
                  <div className="text-sm text-gray-500">
                    Last checked: {new Date(func.lastChecked).toLocaleTimeString()}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {getStatusBadge(func.status)}
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-between items-center pt-4 border-t">
          <div className="text-sm text-gray-600">
            Functions deployed to Supabase Edge Functions
          </div>
          <Button
            onClick={checkAllFunctions}
            disabled={isChecking}
            variant="outline"
            size="sm"
          >
            {isChecking ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Checking...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh Status
              </>
            )}
          </Button>
        </div>

        {deployedCount === totalCount && (
          <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <span className="text-green-800 font-medium">
                All YouTube monitoring functions are deployed and ready!
              </span>
            </div>
            <div className="text-sm text-green-600 mt-1">
              The system should now properly monitor YouTube channels and generate new suggestions.
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default FunctionStatusCard; 