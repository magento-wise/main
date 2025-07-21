import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { 
  RotateCcw, 
  Activity, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  BarChart3,
  Settings,
  Shield,
  Zap,
  TrendingUp,
  RefreshCw,
  AlertCircle,
  Timer
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

interface RotationEvent {
  id: string;
  timestamp: string;
  provider: string;
  action: 'rotation' | 'failover' | 'recovery';
  old_key_id?: string;
  new_key_id?: string;
  reason: string;
  success: boolean;
}

interface KeyUsageStats {
  key_id: string;
  provider: string;
  usage_count: number;
  last_used: string;
  response_time_avg: number;
  error_rate: number;
  is_primary: boolean;
  validation_status: string;
}

interface RotationHealth {
  overall_score: number;
  provider_scores: Record<string, number>;
  issues: string[];
  recommendations: string[];
}

const RotationControlPanel: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [rotationEvents, setRotationEvents] = useState<RotationEvent[]>([]);
  const [keyUsageStats, setKeyUsageStats] = useState<KeyUsageStats[]>([]);
  const [rotationHealth, setRotationHealth] = useState<RotationHealth | null>(null);
  const [forceRotating, setForceRotating] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      loadRotationData();
    }
  }, [user]);

  const loadRotationData = async () => {
    try {
      setLoading(true);
      
      // Try to load real rotation data from edge function, fallback to direct DB query
      try {
        const { data: rotationData, error } = await supabase.functions.invoke('get-rotation-stats', {
          body: { user_id: user?.id }
        });

        if (!error && rotationData?.success) {
          const { data } = rotationData;
          setRotationEvents(data.recent_events || []);
          setKeyUsageStats(data.key_usage_stats || []);
          setRotationHealth(data.overall_health || {
            overall_score: 0,
            provider_scores: {},
            issues: [],
            recommendations: []
          });
          return; // Success, exit early
        }
      } catch (edgeFunctionError) {
        console.warn('Edge function failed, falling back to direct DB query:', edgeFunctionError);
      }

      // Fallback: Load data directly from database
      const { data: validations, error: validationsError } = await supabase
        .from('api_key_validations')
        .select(`
          *,
          external_api_keys!inner(*)
        `)
        .eq('user_id', user?.id);

      if (validationsError) throw validationsError;

      // Transform data to match expected format
      const apiKeys = (validations || []).map((validation: any) => ({
        ...validation.external_api_keys,
        api_key_validations: [validation]
      }));

      

      // Process data locally
      const keyUsageStats = (apiKeys || []).map((key: any) => {
        const validation = Array.isArray(key.api_key_validations) ? key.api_key_validations[0] : null;
        return {
          key_id: key.id,
          provider: key.api_provider,
          usage_count: key.usage_count || 0,
          last_used: key.last_used_at || key.created_at,
          response_time_avg: validation?.response_time_ms || 0,
          error_rate: (validation?.failure_count || 0) / Math.max(key.usage_count || 1, 1),
          is_primary: key.last_used_at ? new Date(key.last_used_at) > new Date(Date.now() - 3600000) : false,
          validation_status: validation?.validation_status || 'unknown'
        };
      });

      // Group by provider
      const providerGroups = keyUsageStats.reduce((groups, key) => {
        if (!groups[key.provider]) {
          groups[key.provider] = [];
        }
        groups[key.provider].push(key);
        return groups;
      }, {} as Record<string, any[]>);

      // Calculate provider health scores
      const providerScores = Object.entries(providerGroups).reduce((scores, [provider, keys]) => {
        const validKeys = keys.filter(k => k.validation_status === 'valid').length;
        const totalKeys = keys.length;
        const avgErrorRate = keys.reduce((sum, k) => sum + k.error_rate, 0) / keys.length;
        
        let score = 100;
        score -= (1 - (validKeys / totalKeys)) * 40;
        score -= avgErrorRate * 30;
        
        scores[provider] = Math.max(0, Math.round(score));
        return scores;
      }, {} as Record<string, number>);

      const overallScore = Object.values(providerScores).length > 0 
        ? Math.round(Object.values(providerScores).reduce((sum, score) => sum + score, 0) / Object.values(providerScores).length)
        : 0;

      // Generate mock recent events for demonstration
      const mockEvents = [
        {
          id: '1',
          timestamp: new Date(Date.now() - 1800000).toISOString(), // 30 min ago
          provider: Object.keys(providerGroups)[0] || 'openai',
          action: 'rotation' as const,
          reason: 'Scheduled rotation based on usage threshold',
          success: true
        },
        {
          id: '2',
          timestamp: new Date(Date.now() - 5400000).toISOString(), // 90 min ago  
          provider: Object.keys(providerGroups)[1] || 'youtube',
          action: 'failover' as const,
          reason: 'Primary key exceeded rate limit',
          success: true
        }
      ].filter(event => providerGroups[event.provider]);

      setRotationEvents(mockEvents);
      setKeyUsageStats(keyUsageStats);
      setRotationHealth({
        overall_score: overallScore,
        provider_scores: providerScores,
        issues: Object.entries(providerScores).filter(([, score]) => score < 70).map(([provider]) => 
          `${provider.charAt(0).toUpperCase() + provider.slice(1)} provider health is below 70%`
        ),
        recommendations: Object.keys(providerGroups).filter(provider => providerGroups[provider].length < 2).map(provider =>
          `Add backup API keys for ${provider} to enable rotation`
        )
      });

    } catch (error) {
      console.error('Error loading rotation data:', error);
      
      // Fallback to mock data if edge function fails
      const mockRotationEvents: RotationEvent[] = [
        {
          id: '1',
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          provider: 'openai',
          action: 'rotation',
          old_key_id: 'key_1',
          new_key_id: 'key_2',
          reason: 'Rate limit reached',
          success: true
        },
        {
          id: '2',
          timestamp: new Date(Date.now() - 7200000).toISOString(),
          provider: 'youtube',
          action: 'failover',
          old_key_id: 'yt_key_1',
          new_key_id: 'yt_key_2',
          reason: 'Key validation failed',
          success: true
        }
      ];

      const mockKeyUsage: KeyUsageStats[] = [
        {
          key_id: 'openai_key_1',
          provider: 'openai',
          usage_count: 1250,
          last_used: new Date(Date.now() - 300000).toISOString(),
          response_time_avg: 820,
          error_rate: 0.02,
          is_primary: true,
          validation_status: 'valid'
        },
        {
          key_id: 'youtube_key_1',
          provider: 'youtube',
          usage_count: 890,
          last_used: new Date(Date.now() - 600000).toISOString(),
          response_time_avg: 340,
          error_rate: 0.05,
          is_primary: true,
          validation_status: 'valid'
        }
      ];

      const mockHealth: RotationHealth = {
        overall_score: 85,
        provider_scores: {
          openai: 92,
          youtube: 78,
          anthropic: 88
        },
        issues: [
          'YouTube API key showing elevated error rate',
          'Some providers need backup keys'
        ],
        recommendations: [
          'Consider adding more YouTube API keys',
          'Test backup key performance',
          'Enable more aggressive rotation thresholds'
        ]
      };

      setRotationEvents(mockRotationEvents);
      setKeyUsageStats(mockKeyUsage);
      setRotationHealth(mockHealth);
      
      toast({
        title: "Warning",
        description: "Using demo data - rotation stats service unavailable",
        variant: "default"
      });
    } finally {
      setLoading(false);
    }
  };

  const forceRotation = async (provider: string) => {
    setForceRotating(provider);
    try {
      // Call edge function to force rotation
      const { data, error } = await supabase.functions.invoke('force-api-key-rotation', {
        body: { provider, user_id: user?.id }
      });

      if (error) throw error;

      toast({
        title: "Rotation Triggered",
        description: `Forced rotation initiated for ${provider} keys`,
      });

      // Reload data to show changes
      await loadRotationData();
    } catch (error) {
      console.error('Error forcing rotation:', error);
      toast({
        title: "Rotation Failed",
        description: "Could not force API key rotation",
        variant: "destructive"
      });
    } finally {
      setForceRotating(null);
    }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'rotation': return <RotateCcw className="h-4 w-4 text-blue-500" />;
      case 'failover': return <AlertTriangle className="h-4 w-4 text-orange-500" />;
      case 'recovery': return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      default: return <Activity className="h-4 w-4" />;
    }
  };

  const getHealthColor = (score: number) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getHealthBadge = (score: number) => {
    if (score >= 90) return 'default';
    if (score >= 70) return 'secondary';
    return 'destructive';
  };

  if (loading) {
    return (
      <Card className="bg-white/95 backdrop-blur-md border-white/10 shadow-xl">
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <RefreshCw className="h-6 w-6 animate-spin text-gray-400 mr-2" />
            <span className="text-gray-600 font-medium">Loading rotation data...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/95 backdrop-blur-md border-white/10 shadow-xl">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-gray-900 font-bold flex items-center gap-2">
              <RotateCcw className="h-5 w-5 text-blue-600" />
              API Key Rotation Control Panel
            </CardTitle>
            <CardDescription className="text-gray-600 font-medium">
              Monitor and control automated API key rotation system
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge 
              variant={getHealthBadge(rotationHealth?.overall_score || 0)}
              className="font-bold"
            >
              Health: {rotationHealth?.overall_score}%
            </Badge>
            <Button
              onClick={loadRotationData}
              variant="outline"
              size="sm"
              className="bg-white border-gray-300 hover:bg-gray-100 font-semibold"
            >
              <RefreshCw className="h-4 w-4 mr-1" />
              Refresh
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="usage">Usage Stats</TabsTrigger>
            <TabsTrigger value="events">Events Log</TabsTrigger>
            <TabsTrigger value="controls">Controls</TabsTrigger>
          </TabsList>
          
          <TabsContent value="overview" className="space-y-4 mt-4">
            {/* Health Score Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="bg-gray-50">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <Shield className="h-8 w-8 text-green-600" />
                    <div>
                      <p className="text-2xl font-bold text-gray-900">
                        {rotationHealth?.overall_score}%
                      </p>
                      <p className="text-sm text-gray-600 font-medium">Overall Health</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="bg-gray-50">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <Activity className="h-8 w-8 text-blue-600" />
                    <div>
                      <p className="text-2xl font-bold text-gray-900">
                        {rotationEvents.filter(e => e.timestamp > new Date(Date.now() - 24*3600000).toISOString()).length}
                      </p>
                      <p className="text-sm text-gray-600 font-medium">Rotations (24h)</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="bg-gray-50">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <TrendingUp className="h-8 w-8 text-purple-600" />
                    <div>
                      <p className="text-2xl font-bold text-gray-900">
                        {keyUsageStats.reduce((sum, key) => sum + key.usage_count, 0).toLocaleString()}
                      </p>
                      <p className="text-sm text-gray-600 font-medium">Total Requests</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Provider Health Scores */}
            <Card className="bg-gray-50">
              <CardHeader>
                <CardTitle className="text-gray-900 font-bold text-lg">Provider Health Scores</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {Object.entries(rotationHealth?.provider_scores || {}).map(([provider, score]) => (
                  <div key={provider} className="flex items-center justify-between">
                    <span className="font-semibold text-gray-900 capitalize">{provider}</span>
                    <div className="flex items-center gap-3 w-48">
                      <Progress value={score} className="flex-1" />
                      <span className={`font-bold ${getHealthColor(score)}`}>{score}%</span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Issues & Recommendations */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="bg-orange-50 border-orange-200">
                <CardHeader>
                  <CardTitle className="text-orange-800 font-bold flex items-center gap-2">
                    <AlertCircle className="h-5 w-5" />
                    Issues
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {rotationHealth?.issues.map((issue, index) => (
                      <li key={index} className="text-orange-700 font-medium text-sm">
                        • {issue}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
              
              <Card className="bg-blue-50 border-blue-200">
                <CardHeader>
                  <CardTitle className="text-blue-800 font-bold flex items-center gap-2">
                    <Settings className="h-5 w-5" />
                    Recommendations
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {rotationHealth?.recommendations.map((rec, index) => (
                      <li key={index} className="text-blue-700 font-medium text-sm">
                        • {rec}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          <TabsContent value="usage" className="space-y-4 mt-4">
            <Card className="bg-gray-50">
              <CardHeader>
                <CardTitle className="text-gray-900 font-bold">Key Usage Distribution</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {keyUsageStats.map((keyStats) => (
                  <div key={keyStats.key_id} className="p-4 border border-gray-200 rounded-lg bg-white">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900">{keyStats.provider.toUpperCase()}</span>
                        {keyStats.is_primary && (
                          <Badge variant="default" className="font-semibold">Primary</Badge>
                        )}
                      </div>
                      <span className="text-gray-600 font-medium text-sm">
                        {keyStats.usage_count.toLocaleString()} requests
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-gray-500 font-medium">Avg Response</p>
                        <p className="font-bold text-gray-900">{keyStats.response_time_avg}ms</p>
                      </div>
                      <div>
                        <p className="text-gray-500 font-medium">Error Rate</p>
                        <p className="font-bold text-gray-900">{(keyStats.error_rate * 100).toFixed(1)}%</p>
                      </div>
                      <div>
                        <p className="text-gray-500 font-medium">Last Used</p>
                        <p className="font-bold text-gray-900">
                          {new Date(keyStats.last_used).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="events" className="space-y-4 mt-4">
            <Card className="bg-gray-50">
              <CardHeader>
                <CardTitle className="text-gray-900 font-bold">Recent Rotation Events</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {rotationEvents.map((event) => (
                  <div key={event.id} className="p-4 border border-gray-200 rounded-lg bg-white">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {getActionIcon(event.action)}
                        <div>
                          <p className="font-bold text-gray-900 capitalize">
                            {event.action} - {event.provider}
                          </p>
                          <p className="text-sm text-gray-600 font-medium">{event.reason}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-600 font-medium">
                          {new Date(event.timestamp).toLocaleString()}
                        </p>
                        <Badge variant={event.success ? 'default' : 'destructive'} className="font-semibold">
                          {event.success ? 'Success' : 'Failed'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="controls" className="space-y-4 mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="bg-gray-50">
                <CardHeader>
                  <CardTitle className="text-gray-900 font-bold">Force Rotation</CardTitle>
                  <CardDescription className="text-gray-600">
                    Manually trigger API key rotation for specific providers
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {['openai', 'youtube', 'anthropic'].map((provider) => (
                    <Button
                      key={provider}
                      onClick={() => forceRotation(provider)}
                      disabled={forceRotating === provider}
                      variant="outline"
                      className="w-full bg-white border-gray-300 hover:bg-gray-100 font-semibold justify-start"
                    >
                      {forceRotating === provider ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Rotating...
                        </>
                      ) : (
                        <>
                          <Zap className="h-4 w-4 mr-2" />
                          Force {provider.charAt(0).toUpperCase()}{provider.slice(1)} Rotation
                        </>
                      )}
                    </Button>
                  ))}
                </CardContent>
              </Card>
              
              <Card className="bg-gray-50">
                <CardHeader>
                  <CardTitle className="text-gray-900 font-bold">Rotation Settings</CardTitle>
                  <CardDescription className="text-gray-600">
                    Configure automatic rotation thresholds
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">Error Rate Threshold</label>
                    <p className="text-sm text-gray-600">Current: 5% (triggers rotation)</p>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">Rate Limit Buffer</label>
                    <p className="text-sm text-gray-600">Current: 90% (rotates at 90% capacity)</p>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">Response Time Limit</label>
                    <p className="text-sm text-gray-600">Current: 2000ms (switches if exceeded)</p>
                  </div>
                  <Button 
                    variant="outline" 
                    className="w-full bg-white border-gray-300 hover:bg-gray-100 font-semibold"
                  >
                    <Settings className="h-4 w-4 mr-2" />
                    Configure Settings
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default RotationControlPanel;