
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Settings, ChevronDown, Youtube, Clock, Shield } from 'lucide-react';
import { useSystemSettings } from '@/hooks/admin/useSystemSettings';
import { useNavigate } from 'react-router-dom';

export const SettingsTab = () => {
  const navigate = useNavigate();
  const {
    isMonitoringEnabled,
    setIsMonitoringEnabled,
    monitoringInterval,
    setMonitoringInterval,
    baseVideoDelayMs,
    setBaseVideoDelayMs,
    extraDelayPer5VideosMs,
    setExtraDelayPer5VideosMs,
    baseBatchDelayMs,
    setBaseBatchDelayMs,
    progressiveBatchDelayMs,
    setProgressiveBatchDelayMs,
    loadBasedDelayCapMs,
    setLoadBasedDelayCapMs,
    enableManualDelayOverride,
    setEnableManualDelayOverride,
    updateSystemSettings
  } = useSystemSettings();

  return (
    <div className="space-y-6">
      {/* Navigation Notice */}
      <Card className="bg-blue-500/10 border-blue-500/20">
        <CardContent className="p-4">
          <div className="flex items-start space-x-3">
            <Youtube className="w-5 h-5 text-blue-400 mt-0.5" />
            <div>
              <h4 className="text-blue-200 font-medium mb-1">Looking for YouTube Shorts & Duration Controls?</h4>
              <p className="text-blue-300/80 text-sm mb-3">
                Video filtering settings (exclude shorts, duration limits) are located in the Admin Panel.
              </p>
              <Button 
                variant="outline" 
                size="sm"
                className="border-blue-400 text-blue-200 hover:bg-blue-500/20"
                onClick={() => navigate('/admin')}
              >
                Go to Admin Panel → YouTube Tab
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* General System Settings */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Settings className="w-5 h-5 mr-2" />
            General System Settings
          </CardTitle>
          <CardDescription className="text-gray-300">
            Configure monitoring and processing settings
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="monitoring-enabled" className="text-white">
                Auto Monitoring Enabled
              </Label>
              <Switch
                id="monitoring-enabled"
                checked={isMonitoringEnabled}
                onCheckedChange={setIsMonitoringEnabled}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="monitoring-interval" className="text-white">
                Monitoring Interval (hours)
              </Label>
              <Input
                id="monitoring-interval"
                type="number"
                value={monitoringInterval}
                onChange={(e) => setMonitoringInterval(Number(e.target.value))}
                className="bg-white/10 border-white/20 text-white"
                min="1"
                max="24"
              />
            </div>
          </div>
          <Button onClick={updateSystemSettings} className="w-full">
            Save General Settings
          </Button>
        </CardContent>
      </Card>

      {/* YouTube Processing Settings */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <Collapsible>
          <CollapsibleTrigger asChild>
            <CardHeader className="cursor-pointer hover:bg-white/5 transition-colors">
              <CardTitle className="text-white flex items-center justify-between">
                <div className="flex items-center">
                  <Youtube className="w-5 h-5 mr-2" />
                  YouTube Processing Settings
                </div>
                <ChevronDown className="w-4 h-4" />
              </CardTitle>
              <CardDescription className="text-gray-300">
                Configure batch processing delays and timing settings
              </CardDescription>
            </CardHeader>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="base-video-delay" className="text-white flex items-center">
                    <Clock className="w-4 h-4 mr-1" />
                    Base Delay Between Videos (ms)
                  </Label>
                  <Input
                    id="base-video-delay"
                    type="number"
                    value={baseVideoDelayMs}
                    onChange={(e) => setBaseVideoDelayMs(Number(e.target.value))}
                    className="bg-white/10 border-white/20 text-white"
                    min="0"
                  />
                  <p className="text-xs text-gray-400">
                    Delay between each video processing task to reduce API pressure
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="extra-delay-per-5" className="text-white">
                    Extra Delay Per 5 Videos (ms)
                  </Label>
                  <Input
                    id="extra-delay-per-5"
                    type="number"
                    value={extraDelayPer5VideosMs}
                    onChange={(e) => setExtraDelayPer5VideosMs(Number(e.target.value))}
                    className="bg-white/10 border-white/20 text-white"
                    min="0"
                  />
                  <p className="text-xs text-gray-400">
                    Additional delay for every 5 videos in a batch
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="base-batch-delay" className="text-white">
                    Base Delay Between Batches (ms)
                  </Label>
                  <Input
                    id="base-batch-delay"
                    type="number"
                    value={baseBatchDelayMs}
                    onChange={(e) => setBaseBatchDelayMs(Number(e.target.value))}
                    className="bg-white/10 border-white/20 text-white"
                    min="0"
                  />
                  <p className="text-xs text-gray-400">
                    Delay before starting each new batch
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="progressive-batch-delay" className="text-white">
                    Progressive Batch Delay (ms per batch)
                  </Label>
                  <Input
                    id="progressive-batch-delay"
                    type="number"
                    value={progressiveBatchDelayMs}
                    onChange={(e) => setProgressiveBatchDelayMs(Number(e.target.value))}
                    className="bg-white/10 border-white/20 text-white"
                    min="0"
                  />
                  <p className="text-xs text-gray-400">
                    Additional delay added for each successive batch
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="load-based-delay-cap" className="text-white">
                    Load-Based Delay Cap (ms)
                  </Label>
                  <Input
                    id="load-based-delay-cap"
                    type="number"
                    value={loadBasedDelayCapMs}
                    onChange={(e) => setLoadBasedDelayCapMs(Number(e.target.value))}
                    className="bg-white/10 border-white/20 text-white"
                    min="0"
                  />
                  <p className="text-xs text-gray-400">
                    Maximum delay added based on number of processed videos
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="manual-delay-override" className="text-white">
                    Enable Manual Delay Override
                  </Label>
                  <Switch
                    id="manual-delay-override"
                    checked={enableManualDelayOverride}
                    onCheckedChange={setEnableManualDelayOverride}
                  />
                  <p className="text-xs text-gray-400">
                    Allow setting custom delay per execution if needed
                  </p>
                </div>
              </div>
              
              <Button onClick={updateSystemSettings} className="w-full">
                Save YouTube Processing Settings
              </Button>
            </CardContent>
          </CollapsibleContent>
        </Collapsible>
      </Card>

      {/* Technical Limits */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Shield className="w-5 h-5 mr-2" />
            Technical Limits
          </CardTitle>
          <CardDescription className="text-gray-300">
            Global system limits that apply to all clients
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="check-interval" className="text-white flex items-center">
                <Clock className="w-4 h-4 mr-1" />
                Check Interval (hours)
              </Label>
              <Input
                id="check-interval"
                type="number"
                defaultValue="6"
                className="bg-white/10 border-white/20 text-white"
                min="1"
                max="24"
              />
              <p className="text-xs text-gray-400">
                System checks every 6 hours (not real-time)
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="max-videos-per-user" className="text-white flex items-center">
                <Youtube className="w-4 h-4 mr-1" />
                Max Videos per User per Day
              </Label>
              <Input
                id="max-videos-per-user"
                type="number"
                defaultValue="20"
                className="bg-white/10 border-white/20 text-white"
                min="1"
                max="100"
              />
              <p className="text-xs text-gray-400">
                Maximum 20 new videos to check per user daily
              </p>
            </div>
          </div>

          <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <Shield className="w-5 h-5 text-amber-400 mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="text-amber-200 font-medium mb-1">Global Impact Warning</h4>
                <p className="text-amber-300/80 text-sm">
                  Changes to these technical limits will affect all clients in the system. These settings help maintain system stability and prevent resource exhaustion.
                </p>
              </div>
            </div>
          </div>

          <Button className="w-full" variant="outline">
            Update Technical Limits
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};
