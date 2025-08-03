
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Settings } from 'lucide-react';
import { useSystemSettings } from '@/hooks/admin/useSystemSettings';

const MonitoringControlsCard = () => {
  const {
    isMonitoringEnabled,
    setIsMonitoringEnabled,
    monitoringInterval,
    setMonitoringInterval,
    updateSystemSettings
  } = useSystemSettings();

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Settings className="w-5 h-5 mr-2" />
          Monitoring Controls
        </CardTitle>
        <CardDescription className="text-gray-300">
          Adjust system-wide content monitoring settings
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <Label htmlFor="monitoring-enabled" className="text-white">Enable Auto Monitoring</Label>
          <Switch
            id="monitoring-enabled"
            checked={isMonitoringEnabled}
            onCheckedChange={(checked) => setIsMonitoringEnabled(checked)}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="monitoring-interval" className="text-white">Monitoring Interval (hours)</Label>
          <Input
            id="monitoring-interval"
            type="number"
            value={monitoringInterval}
            onChange={(e) => setMonitoringInterval(Number(e.target.value))}
          />
        </div>
        <Button onClick={updateSystemSettings} className="w-full bg-purple-600 hover:bg-purple-700 text-white">
          Update Settings
        </Button>
      </CardContent>
    </Card>
  );
};

export default MonitoringControlsCard;
