import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { 
  Play, 
  Pause, 
  Settings, 
  Youtube, 
  FileText, 
  Upload, 
  RotateCcw,
  RefreshCw,
  Activity,
  Clock,
  CheckCircle2
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface AgentHook {
  id: string;
  hook_name: string;
  display_name: string;
  description: string;
  hook_type: string;
  is_enabled: boolean;
  last_triggered_at: string | null;
  trigger_count: number;
  config: any;
}

interface AgentHooksPanelProps {
  onStatsUpdate?: () => void;
}

const AgentHooksPanel = ({ onStatsUpdate }: AgentHooksPanelProps) => {
  const { user } = useAuth();
  const [hooks, setHooks] = useState<AgentHook[]>([]);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (user) {
      loadAgentHooks();
    }
  }, [user]);

  const loadAgentHooks = async () => {
    try {
      setLoading(true);

      const { data: hooksData, error } = await supabase.functions.invoke('agent-hooks/list', {
        body: { userId: user?.id }
      });

      if (error) throw error;

      setHooks(hooksData.hooks || []);
    } catch (error) {
      console.error('Error loading agent hooks:', error);
      toast({
        title: "Error",
        description: "Failed to load agent hooks",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const triggerHook = async (hook: AgentHook) => {
    try {
      setTriggering(prev => ({ ...prev, [hook.id]: true }));

      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user?.id)
        .single();

      const { data: result, error } = await supabase.functions.invoke('agent-hooks/trigger', {
        body: {
          hookId: hook.id,
          userId: user?.id,
          customerId: customer?.id
        }
      });

      if (error) throw error;

      toast({
        title: "Hook Triggered",
        description: `${hook.display_name} executed successfully`,
      });

      await loadAgentHooks();
      onStatsUpdate?.();

    } catch (error) {
      console.error('Error triggering hook:', error);
      toast({
        title: "Hook Failed",
        description: `Failed to execute ${hook.display_name}`,
        variant: "destructive"
      });
    } finally {
      setTriggering(prev => ({ ...prev, [hook.id]: false }));
    }
  };

  const toggleHook = async (hook: AgentHook) => {
    try {
      const { error } = await supabase.functions.invoke('agent-hooks/update', {
        body: {
          hookId: hook.id,
          updates: { is_enabled: !hook.is_enabled }
        }
      });

      if (error) throw error;

      toast({
        title: hook.is_enabled ? "Hook Disabled" : "Hook Enabled",
        description: `${hook.display_name} has been ${hook.is_enabled ? 'disabled' : 'enabled'}`,
      });

      await loadAgentHooks();
    } catch (error) {
      console.error('Error toggling hook:', error);
      toast({
        title: "Error",
        description: "Failed to update hook status",
        variant: "destructive"
      });
    }
  };

  const getHookIcon = (hookName: string) => {
    switch (hookName) {
      case 'monitor_youtube':
        return Youtube;
      case 'process_queue':
        return FileText;
      case 'publish_articles':
        return Upload;
      case 'rotate_api_keys':
        return RotateCcw;
      case 'sync_channels':
        return RefreshCw;
      default:
        return Activity;
    }
  };

  const getHookBadgeColor = (hookName: string) => {
    switch (hookName) {
      case 'monitor_youtube':
        return 'bg-red-500/20 text-red-300 border-red-500/30';
      case 'process_queue':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      case 'publish_articles':
        return 'bg-green-500/20 text-green-300 border-green-500/30';
      case 'rotate_api_keys':
        return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
      case 'sync_channels':
        return 'bg-orange-500/20 text-orange-300 border-orange-500/30';
      default:
        return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
    }
  };

  if (loading) {
    return (
      <Card className="bg-gray-800/50 border-gray-700">
        <CardContent className="p-8">
          <div className="flex items-center justify-center">
            <RefreshCw className="w-6 h-6 animate-spin mr-2 text-white" />
            <span className="text-white">Loading agent hooks...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="bg-gray-800/50 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">Agent Hooks</CardTitle>
          <CardDescription className="text-gray-400">
            Trigger automated actions manually or configure them for regular execution
          </CardDescription>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {hooks.map((hook) => {
          const IconComponent = getHookIcon(hook.hook_name);
          const badgeColor = getHookBadgeColor(hook.hook_name);
          
          return (
            <Card key={hook.id} className="bg-gray-800/50 border-gray-700 hover:bg-gray-800/70 transition-colors">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <IconComponent className="w-6 h-6 text-blue-400" />
                    <div>
                      <CardTitle className="text-lg text-white">{hook.display_name}</CardTitle>
                    </div>
                  </div>
                  <Switch
                    checked={hook.is_enabled}
                    onCheckedChange={() => toggleHook(hook)}
                    className="data-[state=checked]:bg-blue-600"
                  />
                </div>
                <Badge className={`w-fit ${badgeColor}`}>
                  {hook.hook_name.replace('_', ' ').toUpperCase()}
                </Badge>
              </CardHeader>

              <CardContent className="space-y-4">
                <p className="text-sm text-gray-400">{hook.description}</p>

                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-gray-400">
                    <Activity className="w-4 h-4" />
                    <span>Used {hook.trigger_count} times</span>
                  </div>
                  {hook.last_triggered_at && (
                    <div className="flex items-center gap-2 text-gray-400">
                      <Clock className="w-4 h-4" />
                      <span>{new Date(hook.last_triggered_at).toLocaleDateString()}</span>
                    </div>
                  )}
                </div>

                <Button
                  onClick={() => triggerHook(hook)}
                  disabled={!hook.is_enabled || triggering[hook.id]}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600"
                >
                  {triggering[hook.id] ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Running...
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 mr-2" />
                      Trigger Now
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {hooks.length === 0 && (
        <Card className="bg-gray-800/50 border-gray-700">
          <CardContent className="p-8 text-center">
            <Activity className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">No Agent Hooks Found</h3>
            <p className="text-gray-400">
              Agent hooks will be automatically set up when you first visit this page.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AgentHooksPanel;