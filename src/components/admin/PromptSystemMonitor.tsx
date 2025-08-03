import { getPromptMonitorDashboard } from '@/lib/prompt-system/prompt-monitoring';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Shield, AlertCircle, CheckCircle } from 'lucide-react';

interface PromptSystemMonitorProps {
  userEmail: string;
}

export default function PromptSystemMonitor({ userEmail }: PromptSystemMonitorProps) {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    if (userEmail !== 'yacov@ygl.co.il') return;
    const fetchData = () => setData(getPromptMonitorDashboard());
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [userEmail]);

  if (userEmail !== 'yacov@ygl.co.il') return null;

  if (!data) {
    return (
      <Card className="w-full">
        <CardContent className="pt-6">
          <div className="flex items-center space-x-2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
            <span>Loading prompt system data...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const getStatusColor = () => {
    if (data.recentViolations >= 5) return 'destructive';
    if (data.recentViolations > 0) return 'default';
    return 'secondary';
  };

  const getStatusIcon = () => {
    if (data.recentViolations >= 5) return <AlertTriangle className="h-4 w-4" />;
    if (data.recentViolations > 0) return <AlertCircle className="h-4 w-4" />;
    return <CheckCircle className="h-4 w-4" />;
  };

  const statusText = data.recentViolations >= 5 ? 'CRITICAL' : data.recentViolations > 0 ? 'WARNING' : 'HEALTHY';

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Shield className="h-5 w-5" />
            <span>🔐 Prompt System Status</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <p className="text-sm font-medium">Status</p>
              <Badge variant={getStatusColor()} className="flex items-center space-x-1">
                {getStatusIcon()}
                <span>{statusText}</span>
              </Badge>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Total Violations</p>
              <p className="text-2xl font-bold">{data.totalViolations}</p>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Recent Violations</p>
              <p className="text-2xl font-bold text-orange-600">{data.recentViolations}</p>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Average Confidence</p>
              <p className="text-2xl font-bold">{Math.round(data.averageConfidence)}%</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Top Violation Locations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.topLocations.length > 0 ? (
                data.topLocations.map((loc: any, index: number) => (
                  <div key={loc.location} className="flex justify-between items-center p-2 rounded bg-muted">
                    <span className="font-medium">{loc.location}</span>
                    <Badge variant="outline">{loc.count}</Badge>
                  </div>
                ))
              ) : (
                <p className="text-muted-foreground">No violations detected</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Alerts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {data.recentAlerts.length > 0 ? (
                data.recentAlerts.map((alert: any, index: number) => (
                  <div key={index} className="p-2 rounded border border-orange-200 bg-orange-50">
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <p className="text-sm font-medium">{alert.location}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(alert.timestamp).toLocaleString()}
                        </p>
                      </div>
                      <Badge variant="outline">{alert.confidence}%</Badge>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-muted-foreground">No recent alerts</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}