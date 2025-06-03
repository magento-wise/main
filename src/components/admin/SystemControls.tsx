
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { AlertTriangle, Power, Pause, Shield, Settings, Zap } from 'lucide-react';

const SystemControls = () => {
  const { toast } = useToast();
  const [systemState, setSystemState] = useState({
    automationsActive: true,
    maintenanceMode: false,
    newSignupsEnabled: true,
    emergencyMode: false
  });

  const handleEmergencyStop = () => {
    setSystemState(prev => ({ ...prev, automationsActive: false, emergencyMode: true }));
    toast({
      title: "🔴 Emergency Stop Activated",
      description: "All automations have been stopped immediately.",
      variant: "destructive"
    });
  };

  const handleMaintenanceToggle = () => {
    setSystemState(prev => ({ ...prev, maintenanceMode: !prev.maintenanceMode }));
    toast({
      title: systemState.maintenanceMode ? "Maintenance Mode Disabled" : "🔧 Maintenance Mode Enabled",
      description: systemState.maintenanceMode 
        ? "System is now available to clients" 
        : "System is now in maintenance mode"
    });
  };

  const handleSignupToggle = () => {
    setSystemState(prev => ({ ...prev, newSignupsEnabled: !prev.newSignupsEnabled }));
    toast({
      title: systemState.newSignupsEnabled ? "🚫 New Signups Disabled" : "✅ New Signups Enabled",
      description: systemState.newSignupsEnabled 
        ? "New client registrations are now disabled" 
        : "New client registrations are now enabled"
    });
  };

  const handleRestartAutomations = () => {
    setSystemState(prev => ({ ...prev, automationsActive: true, emergencyMode: false }));
    toast({
      title: "🔄 Automations Restarted",
      description: "All client automations have been restarted successfully."
    });
  };

  return (
    <div className="space-y-6">
      {/* Emergency Controls */}
      <Card className="bg-red-500/10 border-red-500/20">
        <CardHeader>
          <CardTitle className="text-red-400 flex items-center">
            <AlertTriangle className="w-5 h-5 mr-2" />
            🚨 Emergency Controls
          </CardTitle>
          <CardDescription className="text-red-300">
            Critical system controls for immediate response
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <Button
              onClick={handleEmergencyStop}
              className="bg-red-600 hover:bg-red-700 text-white"
              size="lg"
            >
              🔴 EMERGENCY STOP ALL
            </Button>
            
            <Button
              onClick={handleRestartAutomations}
              disabled={systemState.automationsActive}
              className="bg-green-600 hover:bg-green-700 text-white"
              size="lg"
            >
              🔄 RESTART AUTOMATIONS
            </Button>
            
            {systemState.emergencyMode && (
              <Badge className="bg-red-500/20 text-red-400 text-lg px-4 py-2">
                EMERGENCY MODE ACTIVE
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* System Status & Toggles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className={`${systemState.automationsActive ? 'bg-green-500/10 border-green-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
          <CardHeader>
            <CardTitle className={`${systemState.automationsActive ? 'text-green-400' : 'text-red-400'} text-lg`}>
              <Zap className="w-5 h-5 inline mr-2" />
              Automations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <div className={`text-2xl font-bold ${systemState.automationsActive ? 'text-green-400' : 'text-red-400'}`}>
                  {systemState.automationsActive ? 'ACTIVE' : 'STOPPED'}
                </div>
                <div className="text-gray-400 text-sm">
                  {systemState.automationsActive ? '47 flows running' : 'All flows stopped'}
                </div>
              </div>
              <Switch
                checked={systemState.automationsActive}
                onCheckedChange={(checked) => setSystemState(prev => ({ ...prev, automationsActive: checked }))}
              />
            </div>
          </CardContent>
        </Card>

        <Card className={`${systemState.maintenanceMode ? 'bg-yellow-500/10 border-yellow-500/20' : 'bg-green-500/10 border-green-500/20'}`}>
          <CardHeader>
            <CardTitle className={`${systemState.maintenanceMode ? 'text-yellow-400' : 'text-green-400'} text-lg`}>
              <Settings className="w-5 h-5 inline mr-2" />
              Maintenance Mode
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <div className={`text-2xl font-bold ${systemState.maintenanceMode ? 'text-yellow-400' : 'text-green-400'}`}>
                  {systemState.maintenanceMode ? 'ON' : 'OFF'}
                </div>
                <div className="text-gray-400 text-sm">
                  {systemState.maintenanceMode ? 'System under maintenance' : 'System operational'}
                </div>
              </div>
              <Switch
                checked={systemState.maintenanceMode}
                onCheckedChange={handleMaintenanceToggle}
              />
            </div>
          </CardContent>
        </Card>

        <Card className={`${systemState.newSignupsEnabled ? 'bg-green-500/10 border-green-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
          <CardHeader>
            <CardTitle className={`${systemState.newSignupsEnabled ? 'text-green-400' : 'text-red-400'} text-lg`}>
              <Shield className="w-5 h-5 inline mr-2" />
              New Signups
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <div className={`text-2xl font-bold ${systemState.newSignupsEnabled ? 'text-green-400' : 'text-red-400'}`}>
                  {systemState.newSignupsEnabled ? 'OPEN' : 'CLOSED'}
                </div>
                <div className="text-gray-400 text-sm">
                  {systemState.newSignupsEnabled ? 'Accepting new clients' : 'Registration disabled'}
                </div>
              </div>
              <Switch
                checked={systemState.newSignupsEnabled}
                onCheckedChange={handleSignupToggle}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* System Health Indicators */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">📊 System Health Overview</CardTitle>
          <CardDescription className="text-gray-300">Real-time system performance indicators</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-3 bg-white/5 rounded-lg">
              <div className="text-2xl font-bold text-green-400">99.8%</div>
              <div className="text-gray-400 text-sm">Uptime</div>
            </div>
            <div className="text-center p-3 bg-white/5 rounded-lg">
              <div className="text-2xl font-bold text-blue-400">2.3s</div>
              <div className="text-gray-400 text-sm">Avg Response</div>
            </div>
            <div className="text-center p-3 bg-white/5 rounded-lg">
              <div className="text-2xl font-bold text-purple-400">156</div>
              <div className="text-gray-400 text-sm">Active Flows</div>
            </div>
            <div className="text-center p-3 bg-white/5 rounded-lg">
              <div className="text-2xl font-bold text-orange-400">3</div>
              <div className="text-gray-400 text-sm">Pending Issues</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">⚡ Quick Actions</CardTitle>
          <CardDescription className="text-gray-300">Common administrative tasks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
              🔄 Restart Failed Flows
            </Button>
            <Button variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
              📧 Send System Alert
            </Button>
            <Button variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
              🧹 Clear Cache
            </Button>
            <Button variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
              📊 Generate Report
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SystemControls;
