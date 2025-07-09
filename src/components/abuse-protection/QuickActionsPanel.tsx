import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { 
  Shield, 
  AlertTriangle, 
  Download, 
  RefreshCw, 
  Settings, 
  Lock, 
  Users, 
  FileText,
  Zap,
  Ban
} from 'lucide-react';

const QuickActionsPanel = () => {
  const [lockdownMode, setLockdownMode] = useState(false);
  const [autoBlock, setAutoBlock] = useState(true);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleLockdownToggle = async (enabled: boolean) => {
    setLoading(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setLockdownMode(enabled);
    toast({
      title: enabled ? "Lockdown Mode Activated" : "Lockdown Mode Deactivated",
      description: enabled ? 
        "New user registrations have been temporarily disabled" :
        "Normal operations resumed",
      variant: enabled ? "destructive" : "default",
    });
    setLoading(false);
  };

  const handleQuotaReset = async () => {
    setLoading(true);
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    toast({
      title: "Quotas Reset",
      description: "All free account limits have been reset for the new period",
    });
    setLoading(false);
  };

  const handleExportLogs = async () => {
    setLoading(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Simulate file download
    const element = document.createElement('a');
    element.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent('Security logs exported...');
    element.download = `security-logs-${new Date().toISOString().split('T')[0]}.txt`;
    element.click();
    
    toast({
      title: "Logs Exported",
      description: "Security logs have been downloaded to your device",
    });
    setLoading(false);
  };

  const emergencyActions = [
    {
      title: "Emergency Lockdown",
      description: "Temporarily disable new registrations",
      icon: Lock,
      action: () => handleLockdownToggle(!lockdownMode),
      variant: "destructive" as const,
      active: lockdownMode,
    },
    {
      title: "Reset All Quotas",
      description: "Bulk reset free account limits",
      icon: RefreshCw,
      action: handleQuotaReset,
      variant: "secondary" as const,
    },
    {
      title: "Export Security Logs",
      description: "Download logs for analysis",
      icon: Download,
      action: handleExportLogs,
      variant: "outline" as const,
    },
  ];

  const investigationActions = [
    {
      title: "Deep User Analysis",
      description: "Investigate user behavior patterns",
      icon: Users,
      count: 12,
    },
    {
      title: "Domain Investigation",
      description: "Analyze WordPress domain usage",
      icon: Shield,
      count: 3,
    },
    {
      title: "Generate Report",
      description: "Create abuse activity summary",
      icon: FileText,
      count: null,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Emergency Controls */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <AlertTriangle className="w-5 h-5 mr-2" />
            Emergency Controls
          </CardTitle>
          <CardDescription className="text-gray-300">
            Critical system protection and emergency response actions
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {emergencyActions.map((action, index) => (
            <div key={index} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10">
              <div className="flex items-center gap-3">
                <action.icon className="w-5 h-5 text-blue-400" />
                <div>
                  <div className="text-white font-medium">{action.title}</div>
                  <div className="text-gray-400 text-sm">{action.description}</div>
                </div>
              </div>
              {action.title === "Emergency Lockdown" ? (
                <div className="flex items-center gap-2">
                  {lockdownMode && (
                    <Badge variant="destructive" className="bg-red-500/20 text-red-400">
                      Active
                    </Badge>
                  )}
                  <Switch
                    checked={lockdownMode}
                    onCheckedChange={handleLockdownToggle}
                    disabled={loading}
                  />
                </div>
              ) : (
                <Button
                  variant={action.variant}
                  size="sm"
                  onClick={action.action}
                  disabled={loading}
                  className="min-w-[80px]"
                >
                  {loading ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    action.title.split(' ')[0]
                  )}
                </Button>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Investigation Queue */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Zap className="w-5 h-5 mr-2" />
            Investigation Queue
          </CardTitle>
          <CardDescription className="text-gray-300">
            Pending investigations and flagged activities
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {investigationActions.map((action, index) => (
            <div key={index} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10">
              <div className="flex items-center gap-3">
                <action.icon className="w-4 h-4 text-yellow-400" />
                <div>
                  <div className="text-white text-sm font-medium">{action.title}</div>
                  <div className="text-gray-400 text-xs">{action.description}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {action.count && (
                  <Badge variant="secondary" className="bg-yellow-500/20 text-yellow-400">
                    {action.count}
                  </Badge>
                )}
                <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white">
                  Investigate
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* System Settings */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Settings className="w-5 h-5 mr-2" />
            Protection Settings
          </CardTitle>
          <CardDescription className="text-gray-300">
            Configure automated protection behaviors
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-white text-sm font-medium">Auto-Block Suspicious IPs</div>
              <div className="text-gray-400 text-xs">Automatically block IPs with multiple violations</div>
            </div>
            <Switch
              checked={autoBlock}
              onCheckedChange={setAutoBlock}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <div className="text-white text-sm font-medium">Real-time Monitoring</div>
              <div className="text-gray-400 text-xs">Monitor all activities in real-time</div>
            </div>
            <Badge className="bg-green-500/20 text-green-400">
              Active
            </Badge>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <div className="text-white text-sm font-medium">Email Notifications</div>
              <div className="text-gray-400 text-xs">Send alerts for critical security events</div>
            </div>
            <Badge className="bg-blue-500/20 text-blue-400">
              Enabled
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">System Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-400">98.7%</div>
              <div className="text-xs text-gray-400">Uptime</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-400">0.3s</div>
              <div className="text-xs text-gray-400">Response</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-400">247</div>
              <div className="text-xs text-gray-400">Blocked</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-400">3</div>
              <div className="text-xs text-gray-400">Alerts</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default QuickActionsPanel;