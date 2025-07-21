import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Youtube, Clock, Users, Play, Pause, AlertCircle, CheckCircle, Settings } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface ChannelScanInfo {
  channel_id: string;
  channel_name: string;
  customer_name: string;
  plan_name: string;
  scan_frequency_minutes: number;
  last_scan_at: string | null;
  next_scan_at: string | null;
  monitoring_status: string;
  videos_processed: number;
  user_id: string;
  customer_id: string;
}

interface UserPlanOverride {
  id: string;
  user_id: string;
  plan_id: string;
  articles_per_month_override: number | null;
  max_channels_override: number | null;
  scan_frequency_override: number | null;
  customer_name: string;
  plan_name: string;
}

const YouTubeScanControl = () => {
  const [channels, setChannels] = useState<ChannelScanInfo[]>([]);
  const [overrides, setOverrides] = useState<UserPlanOverride[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedChannel, setSelectedChannel] = useState<ChannelScanInfo | null>(null);
  const [isOverrideDialogOpen, setIsOverrideDialogOpen] = useState(false);
  const [overrideForm, setOverrideForm] = useState({
    user_id: '',
    plan_id: '',
    scan_frequency_override: '',
    max_channels_override: '',
    articles_per_month_override: '',
  });

  useEffect(() => {
    fetchChannelData();
    fetchOverrides();
  }, []);

  const fetchChannelData = async () => {
    try {
      // Get channel data with customer and plan information
      const { data, error } = await supabase
        .from('youtube_channels')
        .select(`
          channel_id,
          channel_name,
          last_scan_at,
          next_scan_at,
          monitoring_status,
          customer_id,
          customers!youtube_channels_customer_id_fkey (
            full_name,
            user_id,
            plan_id,
            billing_plans (
              name,
              scan_frequency_minutes
            )
          )
        `);

      if (error) throw error;

      const processedData = data?.map(channel => ({
        channel_id: channel.channel_id,
        channel_name: channel.channel_name || 'Unknown Channel',
        customer_name: (channel.customers as any)?.full_name || 'Unknown Customer',
        plan_name: (channel.customers as any)?.billing_plans?.name || 'Free',
        scan_frequency_minutes: (channel.customers as any)?.billing_plans?.scan_frequency_minutes || 720,
        last_scan_at: channel.last_scan_at,
        next_scan_at: channel.next_scan_at,
        monitoring_status: channel.monitoring_status || 'inactive',
        videos_processed: 0,
        user_id: (channel.customers as any)?.user_id || '',
        customer_id: channel.customer_id || '',
      })) || [];

      setChannels(processedData);
    } catch (error) {
      console.error('Error fetching channel data:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch channel data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchOverrides = async () => {
    try {
      const { data, error } = await supabase
        .from('user_plan_overrides')
        .select(`
          *,
          billing_plans!user_plan_overrides_plan_id_fkey (name)
        `);

      if (error) throw error;

      // Get customer names separately since we can't easily join across auth.users
      const overridesWithCustomers = await Promise.all((data || []).map(async (override) => {
        const { data: customerData } = await supabase
          .from('customers')
          .select('full_name')
          .eq('user_id', override.user_id)
          .single();

        return {
          ...override,
          customer_name: customerData?.full_name || 'Unknown Customer',
          plan_name: (override.billing_plans as any)?.name || 'Unknown Plan',
        };
      }));

      setOverrides(overridesWithCustomers);
    } catch (error) {
      console.error('Error fetching overrides:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch user overrides',
        variant: 'destructive',
      });
    }
  };

  const forceScan = async (channelId: string, customerId: string) => {
    try {
      const { error } = await supabase.functions.invoke('schedule-youtube-monitor', {
        body: {
          action: 'force_scan_channel',
          channel_id: channelId,
          customer_id: customerId
        }
      });

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Channel scan has been triggered',
      });

      // Refresh data
      fetchChannelData();
    } catch (error) {
      console.error('Error forcing scan:', error);
      toast({
        title: 'Error',
        description: 'Failed to trigger channel scan',
        variant: 'destructive',
      });
    }
  };

  const updateScanFrequency = async (channelId: string, frequency: number) => {
    try {
      // Calculate next scan time
      const nextScanAt = new Date(Date.now() + frequency * 60 * 1000);

      const { error } = await supabase
        .from('youtube_channels')
        .update({
          next_scan_at: nextScanAt.toISOString(),
        })
        .eq('channel_id', channelId);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Scan frequency updated',
      });

      fetchChannelData();
    } catch (error) {
      console.error('Error updating scan frequency:', error);
      toast({
        title: 'Error',
        description: 'Failed to update scan frequency',
        variant: 'destructive',
      });
    }
  };

  const formatFrequency = (minutes: number) => {
    if (minutes >= 1440) return `${Math.floor(minutes / 1440)} days`;
    if (minutes >= 60) return `${Math.floor(minutes / 60)} hours`;
    return `${minutes} minutes`;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      case 'paused':
        return <Pause className="w-4 h-4 text-yellow-500" />;
      default:
        return <Clock className="w-4 h-4 text-gray-500" />;
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto py-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center">
            <Youtube className="w-8 h-8 mr-2 text-red-500" />
            YouTube Scan Control
          </h1>
          <p className="text-muted-foreground">
            Monitor and control YouTube channel scanning across all users
          </p>
        </div>

        <Button onClick={fetchChannelData}>
          <Settings className="w-4 h-4 mr-2" />
          Refresh Data
        </Button>
      </div>

      {/* System Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center">
              <Youtube className="w-8 h-8 text-blue-600" />
              <div className="ml-2">
                <p className="text-sm font-medium text-muted-foreground">Total Channels</p>
                <p className="text-2xl font-bold">{channels.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center">
              <CheckCircle className="w-8 h-8 text-green-600" />
              <div className="ml-2">
                <p className="text-sm font-medium text-muted-foreground">Active Monitoring</p>
                <p className="text-2xl font-bold">
                  {channels.filter(c => c.monitoring_status === 'active').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center">
              <AlertCircle className="w-8 h-8 text-red-600" />
              <div className="ml-2">
                <p className="text-sm font-medium text-muted-foreground">Error Status</p>
                <p className="text-2xl font-bold">
                  {channels.filter(c => c.monitoring_status === 'error').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center">
              <Users className="w-8 h-8 text-purple-600" />
              <div className="ml-2">
                <p className="text-sm font-medium text-muted-foreground">User Overrides</p>
                <p className="text-2xl font-bold">{overrides.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Channel Monitoring Table */}
      <Card>
        <CardHeader>
          <CardTitle>Channel Monitoring Status</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Channel</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Frequency</TableHead>
                <TableHead>Last Scan</TableHead>
                <TableHead>Next Scan</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {channels.map((channel) => (
                <TableRow key={`${channel.channel_id}-${channel.customer_id}`}>
                  <TableCell>
                    <div className="font-medium">{channel.channel_name}</div>
                    <div className="text-sm text-muted-foreground">
                      {channel.channel_id}
                    </div>
                  </TableCell>
                  <TableCell>{channel.customer_name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{channel.plan_name}</Badge>
                  </TableCell>
                  <TableCell>{formatFrequency(channel.scan_frequency_minutes)}</TableCell>
                  <TableCell>
                    {channel.last_scan_at 
                      ? formatDistanceToNow(new Date(channel.last_scan_at), { addSuffix: true })
                      : 'Never'
                    }
                  </TableCell>
                  <TableCell>
                    {channel.next_scan_at 
                      ? formatDistanceToNow(new Date(channel.next_scan_at), { addSuffix: true })
                      : 'Not scheduled'
                    }
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center">
                      {getStatusIcon(channel.monitoring_status)}
                      <span className="ml-2 capitalize">{channel.monitoring_status}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => forceScan(channel.channel_id, channel.customer_id)}
                    >
                      <Play className="w-4 h-4 mr-1" />
                      Force Scan
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* User Overrides Table */}
      {overrides.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>User Plan Overrides</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Base Plan</TableHead>
                  <TableHead>Scan Frequency Override</TableHead>
                  <TableHead>Channels Override</TableHead>
                  <TableHead>Articles Override</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overrides.map((override) => (
                  <TableRow key={override.id}>
                    <TableCell>{override.customer_name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{override.plan_name}</Badge>
                    </TableCell>
                    <TableCell>
                      {override.scan_frequency_override 
                        ? formatFrequency(override.scan_frequency_override)
                        : 'No override'
                      }
                    </TableCell>
                    <TableCell>
                      {override.max_channels_override || 'No override'}
                    </TableCell>
                    <TableCell>
                      {override.articles_per_month_override || 'No override'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default YouTubeScanControl;