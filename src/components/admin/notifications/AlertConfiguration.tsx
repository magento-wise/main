
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { AlertTriangle, Mail, MessageSquare } from 'lucide-react';

interface AlertSettings {
  systemDowntime: boolean;
  highErrorRate: boolean;
  costThreshold: boolean;
  usageWarning: boolean;
  flowFailures: boolean;
  newSignups: boolean;
  weeklyReports: boolean;
  smsAlerts: boolean;
}

interface AlertConfigurationProps {
  alertSettings: AlertSettings;
  onSettingChange: (setting: string, value: boolean) => void;
}

const AlertConfiguration = ({ alertSettings, onSettingChange }: AlertConfigurationProps) => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white">🚨 Alert Configuration</CardTitle>
        <CardDescription className="text-gray-300">
          Configure when and how you want to be notified
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Critical Alerts */}
          <div>
            <h3 className="text-white font-medium mb-4 flex items-center">
              <AlertTriangle className="w-4 h-4 mr-2 text-red-400" />
              Critical Alerts (SMS + Email)
            </h3>
            <div className="space-y-4 pl-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-white">System downtime {'>'} 5 minutes</div>
                  <div className="text-gray-400 text-sm">Immediate notification for system outages</div>
                </div>
                <Switch
                  checked={alertSettings.systemDowntime}
                  onCheckedChange={(value) => onSettingChange('systemDowntime', value)}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-white">Error rate {'>'} 10% for 30 minutes</div>
                  <div className="text-gray-400 text-sm">High error rate threshold</div>
                </div>
                <Switch
                  checked={alertSettings.highErrorRate}
                  onCheckedChange={(value) => onSettingChange('highErrorRate', value)}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-white">API costs exceed $500/month</div>
                  <div className="text-gray-400 text-sm">Budget threshold protection</div>
                </div>
                <Switch
                  checked={alertSettings.costThreshold}
                  onCheckedChange={(value) => onSettingChange('costThreshold', value)}
                />
              </div>
            </div>
          </div>

          {/* Warning Alerts */}
          <div>
            <h3 className="text-white font-medium mb-4 flex items-center">
              <Mail className="w-4 h-4 mr-2 text-yellow-400" />
              Warning Alerts (Email Only)
            </h3>
            <div className="space-y-4 pl-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-white">Client approaching usage limit (80%)</div>
                  <div className="text-gray-400 text-sm">Early warning for client overages</div>
                </div>
                <Switch
                  checked={alertSettings.usageWarning}
                  onCheckedChange={(value) => onSettingChange('usageWarning', value)}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-white">Flow failures {'>'} 3 per day</div>
                  <div className="text-gray-400 text-sm">Workflow reliability monitoring</div>
                </div>
                <Switch
                  checked={alertSettings.flowFailures}
                  onCheckedChange={(value) => onSettingChange('flowFailures', value)}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-white">New client signup</div>
                  <div className="text-gray-400 text-sm">Customer acquisition notifications</div>
                </div>
                <Switch
                  checked={alertSettings.newSignups}
                  onCheckedChange={(value) => onSettingChange('newSignups', value)}
                />
              </div>
            </div>
          </div>

          {/* Reports */}
          <div>
            <h3 className="text-white font-medium mb-4 flex items-center">
              <MessageSquare className="w-4 h-4 mr-2 text-blue-400" />
              Weekly Reports (Email)
            </h3>
            <div className="space-y-4 pl-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-white">Weekly summary report</div>
                  <div className="text-gray-400 text-sm">Revenue, growth metrics, and system health</div>
                </div>
                <Switch
                  checked={alertSettings.weeklyReports}
                  onCheckedChange={(value) => onSettingChange('weeklyReports', value)}
                />
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AlertConfiguration;
