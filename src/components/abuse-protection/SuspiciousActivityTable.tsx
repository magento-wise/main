import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { AlertTriangle, Eye, Ban, CheckCircle, Clock } from 'lucide-react';

interface SuspiciousActivity {
  id: string;
  user_id: string | null;
  abuse_type: string;
  severity: string;
  details: any;
  created_at: string;
  resolved: boolean;
  resolved_by: string | null;
  resolved_at: string | null;
  ip_address: unknown;
}

interface DomainActivity {
  domain: string;
  primaryUser: string;
  connectedAccounts: number;
  freeArticlesUsed: number;
  lastActivity: string;
  riskScore: 'low' | 'medium' | 'high';
}

const SuspiciousActivityTable = () => {
  const [activities, setActivities] = useState<SuspiciousActivity[]>([]);
  const [domains, setDomains] = useState<DomainActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<'logs' | 'domains'>('logs');
  const { toast } = useToast();

  useEffect(() => {
    if (activeView === 'logs') {
      fetchSuspiciousActivities();
    } else {
      fetchDomainActivities();
    }
  }, [activeView]);

  const fetchSuspiciousActivities = async () => {
    try {
      const { data, error } = await supabase
        .from('abuse_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setActivities(data || []);
    } catch (error) {
      console.error('Error fetching suspicious activities:', error);
      toast({
        title: "Error",
        description: "Failed to load suspicious activities",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchDomainActivities = async () => {
    try {
      // Fetch domain ownership data with user info
      const { data: domainData, error } = await supabase
        .from('domain_ownership')
        .select(`
          domain_url,
          primary_user_id,
          created_at,
          profiles:primary_user_id (full_name)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Transform data for display - no mock data
      const realDomains: DomainActivity[] = (domainData || []).map((domain) => ({
        domain: domain.domain_url,
        primaryUser: (domain.profiles as any)?.full_name || 'Unknown User',
        connectedAccounts: 1, // Since we enforce uniqueness
        freeArticlesUsed: 0, // Real data would come from usage tracking
        lastActivity: domain.created_at,
        riskScore: 'low' as const // Would be calculated from real activity patterns
      }));

      setDomains(realDomains);
    } catch (error) {
      console.error('Error fetching domain activities:', error);
      toast({
        title: "Error",
        description: "Failed to load domain activities",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const resolveActivity = async (activityId: string) => {
    try {
      const { error } = await supabase
        .from('abuse_logs')
        .update({ 
          resolved: true,
          resolved_at: new Date().toISOString()
        })
        .eq('id', activityId);

      if (error) throw error;

      setActivities(activities.map(activity => 
        activity.id === activityId ? { ...activity, resolved: true } : activity
      ));

      toast({
        title: "Activity Resolved",
        description: "Suspicious activity has been marked as resolved",
      });
    } catch (error) {
      console.error('Error resolving activity:', error);
      toast({
        title: "Error",
        description: "Failed to resolve activity",
        variant: "destructive",
      });
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'bg-red-500/20 text-red-400';
      case 'medium': return 'bg-yellow-500/20 text-yellow-400';
      case 'low': return 'bg-green-500/20 text-green-400';
      default: return 'bg-gray-500/20 text-gray-400';
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'high': return 'text-red-400';
      case 'medium': return 'text-yellow-400';
      case 'low': return 'text-green-400';
      default: return 'text-gray-400';
    }
  };

  if (loading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Suspicious Activity Monitor</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-gray-400 text-center py-8">Loading activity data...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <AlertTriangle className="w-5 h-5 mr-2" />
          Suspicious Activity Monitor
        </CardTitle>
        <CardDescription className="text-gray-300">
          Monitor and investigate suspicious user behavior and domain usage
        </CardDescription>
        <div className="flex gap-2 mt-4">
          <Button
            variant={activeView === 'logs' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveView('logs')}
          >
            Activity Logs
          </Button>
          <Button
            variant={activeView === 'domains' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveView('domains')}
          >
            Domain Analysis
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {activeView === 'logs' ? (
          <Table>
            <TableHeader>
              <TableRow className="border-white/10">
                <TableHead className="text-gray-300">Severity</TableHead>
                <TableHead className="text-gray-300">Type</TableHead>
                <TableHead className="text-gray-300">Details</TableHead>
                <TableHead className="text-gray-300">IP Address</TableHead>
                <TableHead className="text-gray-300">Time</TableHead>
                <TableHead className="text-gray-300">Status</TableHead>
                <TableHead className="text-gray-300">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activities.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    <div className="text-gray-400">No data</div>
                    <p className="text-gray-500 text-sm mt-1">No suspicious activities detected</p>
                  </TableCell>
                </TableRow>
              ) : (
                activities.map((activity) => (
                <TableRow key={activity.id} className="border-white/10">
                  <TableCell>
                    <Badge className={getSeverityColor(activity.severity)}>
                      {activity.severity}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-white">{activity.abuse_type}</TableCell>
                  <TableCell className="text-gray-300 max-w-xs">
                    {typeof activity.details === 'object' ? 
                      JSON.stringify(activity.details).substring(0, 50) + '...' :
                      activity.details || 'No details available'
                    }
                  </TableCell>
                  <TableCell className="text-gray-400 font-mono">
                    {activity.ip_address?.toString() || 'N/A'}
                  </TableCell>
                  <TableCell className="text-gray-400">
                    {new Date(activity.created_at).toLocaleString()}
                  </TableCell>
                  <TableCell>
                    {activity.resolved ? (
                      <Badge className="bg-green-500/20 text-green-400">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Resolved
                      </Badge>
                    ) : (
                      <Badge className="bg-yellow-500/20 text-yellow-400">
                        <Clock className="w-3 h-3 mr-1" />
                        Pending
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-gray-400 hover:text-white"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      {!activity.resolved && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-green-400 hover:text-green-300"
                          onClick={() => resolveActivity(activity.id)}
                        >
                          <CheckCircle className="w-4 h-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-400 hover:text-red-300"
                      >
                        <Ban className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-white/10">
                <TableHead className="text-gray-300">WordPress Domain</TableHead>
                <TableHead className="text-gray-300">Primary User</TableHead>
                <TableHead className="text-gray-300">Connected Accounts</TableHead>
                <TableHead className="text-gray-300">Free Articles Used</TableHead>
                <TableHead className="text-gray-300">Last Activity</TableHead>
                <TableHead className="text-gray-300">Risk Score</TableHead>
                <TableHead className="text-gray-300">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {domains.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    <div className="text-gray-400">No data</div>
                    <p className="text-gray-500 text-sm mt-1">No domain activities to analyze</p>
                  </TableCell>
                </TableRow>
              ) : (
                domains.map((domain, index) => (
                <TableRow key={index} className="border-white/10">
                  <TableCell className="text-white font-medium">{domain.domain}</TableCell>
                  <TableCell className="text-gray-300">{domain.primaryUser}</TableCell>
                  <TableCell className="text-center">{domain.connectedAccounts}</TableCell>
                  <TableCell className="text-center">{domain.freeArticlesUsed}/4</TableCell>
                  <TableCell className="text-gray-400">
                    {new Date(domain.lastActivity).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <span className={`font-medium ${getRiskColor(domain.riskScore)}`}>
                      🔴 {domain.riskScore === 'high' ? 'High' : domain.riskScore === 'medium' ? 'Medium' : 'Low'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-blue-400 border-blue-400/30 hover:bg-blue-400/10"
                    >
                      View Details
                    </Button>
                  </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};

export default SuspiciousActivityTable;