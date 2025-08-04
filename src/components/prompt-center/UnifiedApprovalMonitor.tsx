/**
 * UNIFIED APPROVAL SYSTEM MONITORING DASHBOARD
 * 
 * Real-time monitoring and management of the unified approval system
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertTriangle, 
  RefreshCw,
  Lock,
  Unlock,
  BarChart3,
  Activity,
  Shield
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { UnifiedApprovalService } from '@/services/UnifiedApprovalService';
import { toast } from '@/hooks/use-toast';

interface ApprovalStats {
  total_attempts: number;
  successful: number;
  failed: number;
  duplicates_prevented: number;
  already_approved: number;
  avg_processing_time_ms: number;
  success_rate: number;
  currently_locked: number;
  time_period_hours: number;
}

interface AuditLogEntry {
  id: string;
  preview_id: string;
  action: string;
  source: string;
  success: boolean;
  error_message?: string;
  processing_time_ms?: number;
  created_at: string;
}

export const UnifiedApprovalMonitor: React.FC = () => {
  const [stats, setStats] = useState<ApprovalStats | null>(null);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Load statistics from database
  const loadDatabaseStats = async () => {
    try {
      const { data, error } = await supabase.rpc('get_approval_statistics', {
        p_hours_back: 24
      });

      if (error) throw error;
      setStats(data);
    } catch (error) {
      console.error('Failed to load database stats:', error);
    }
  };

  // Load audit log
  const loadAuditLog = async () => {
    try {
      const { data, error } = await supabase
        .from('approval_audit')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setAuditLog(data || []);
    } catch (error) {
      console.error('Failed to load audit log:', error);
    }
  };

  // Load all data
  const loadData = async () => {
    setIsLoading(true);
    await Promise.all([
      loadDatabaseStats(),
      loadAuditLog()
    ]);
    setIsLoading(false);
  };

  // Auto-refresh effect
  useEffect(() => {
    loadData();

    if (autoRefresh) {
      const interval = setInterval(loadData, 5000); // Refresh every 5 seconds
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  // Get frontend statistics
  const frontendStats = UnifiedApprovalService.getStatistics();
  const currentlyProcessing = UnifiedApprovalService.getCurrentlyProcessing();
  const frontendAuditLog = UnifiedApprovalService.getAuditLog(20);

  // Force release lock
  const forceReleaseLock = async (previewId: string) => {
    try {
      const { data, error } = await supabase.rpc('force_release_approval_lock', {
        p_preview_id: previewId
      });

      if (error) throw error;

      toast({
        title: "Lock Released",
        description: `Force released lock for preview ${previewId}`,
      });

      loadData();
    } catch (error: any) {
      toast({
        title: "Error",
        description: `Failed to release lock: ${error.message}`,
        variant: "destructive"
      });
    }
  };

  // Cleanup expired locks
  const cleanupExpiredLocks = async () => {
    try {
      const { data, error } = await supabase.rpc('cleanup_expired_approval_locks');

      if (error) throw error;

      toast({
        title: "Cleanup Complete",
        description: `Cleaned up ${data || 0} expired locks`,
      });

      loadData();
    } catch (error: any) {
      toast({
        title: "Error",
        description: `Failed to cleanup locks: ${error.message}`,
        variant: "destructive"
      });
    }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'completed': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'failed': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'duplicate_prevented': return <Shield className="w-4 h-4 text-yellow-500" />;
      case 'already_approved': return <CheckCircle className="w-4 h-4 text-blue-500" />;
      case 'started': return <Clock className="w-4 h-4 text-gray-500" />;
      default: return <Activity className="w-4 h-4 text-gray-400" />;
    }
  };

  const getActionBadge = (action: string, success?: boolean) => {
    if (action === 'completed') return <Badge className="bg-green-600">Success</Badge>;
    if (action === 'failed') return <Badge variant="destructive">Failed</Badge>;
    if (action === 'duplicate_prevented') return <Badge className="bg-yellow-600">Duplicate</Badge>;
    if (action === 'already_approved') return <Badge className="bg-blue-600">Already Done</Badge>;
    if (action === 'started') return <Badge variant="outline">Started</Badge>;
    return <Badge variant="secondary">{action}</Badge>;
  };

  if (isLoading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <RefreshCw className="w-6 h-6 animate-spin text-blue-400 mr-2" />
            <span className="text-white">Loading approval system data...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Unified Approval System Monitor</h2>
          <p className="text-gray-400">Real-time monitoring and management</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={autoRefresh ? 'bg-green-600 text-white' : ''}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${autoRefresh ? 'animate-spin' : ''}`} />
            Auto Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={loadData}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh Now
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Database Stats */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-300">Database (24h)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-400">Success Rate</span>
                <span className="text-white font-medium">{stats?.success_rate || 0}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Total</span>
                <span className="text-white">{stats?.total_attempts || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Duplicates</span>
                <span className="text-yellow-400">{stats?.duplicates_prevented || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Avg Time</span>
                <span className="text-white">{Math.round(stats?.avg_processing_time_ms || 0)}ms</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Frontend Stats */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-300">Frontend (Session)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-400">Success Rate</span>
                <span className="text-white font-medium">{frontendStats.successRate.toFixed(1)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Total</span>
                <span className="text-white">{frontendStats.total}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Duplicates</span>
                <span className="text-yellow-400">{frontendStats.duplicatesPrevented}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Processing</span>
                <span className="text-blue-400">{frontendStats.currentlyProcessing}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Active Locks */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-300">Active Locks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-400">Database</span>
                <span className="text-white">{stats?.currently_locked || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Frontend</span>
                <span className="text-white">{currentlyProcessing.length}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={cleanupExpiredLocks}
                className="w-full mt-2"
              >
                <Unlock className="w-4 h-4 mr-2" />
                Cleanup Expired
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* System Health */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-300">System Health</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Status</span>
                <Badge className="bg-green-600">Healthy</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Failed (24h)</span>
                <span className="text-red-400">{stats?.failed || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Success (24h)</span>
                <span className="text-green-400">{stats?.successful || 0}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Currently Processing */}
      {currentlyProcessing.length > 0 && (
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-yellow-400" />
              Currently Processing ({currentlyProcessing.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {currentlyProcessing.map(previewId => (
                <div key={previewId} className="flex items-center justify-between p-2 bg-white/5 rounded">
                  <span className="text-white font-mono text-sm">{previewId}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => UnifiedApprovalService.forceReleaseLock(previewId)}
                  >
                    <Unlock className="w-4 h-4 mr-1" />
                    Force Release
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Database Audit Log */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-400" />
              Database Audit Log
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {auditLog.map(entry => (
                <div key={entry.id} className="flex items-center justify-between p-2 bg-white/5 rounded text-sm">
                  <div className="flex items-center gap-2">
                    {getActionIcon(entry.action)}
                    <span className="text-white font-mono">{entry.preview_id.slice(0, 8)}</span>
                    <span className="text-gray-400">{entry.source}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {getActionBadge(entry.action, entry.success)}
                    {entry.processing_time_ms && (
                      <span className="text-gray-400">{entry.processing_time_ms}ms</span>
                    )}
                    <span className="text-gray-500 text-xs">
                      {new Date(entry.created_at).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Frontend Audit Log */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-green-400" />
              Frontend Audit Log
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {frontendAuditLog.map((entry, index) => (
                <div key={index} className="flex items-center justify-between p-2 bg-white/5 rounded text-sm">
                  <div className="flex items-center gap-2">
                    {getActionIcon(entry.action)}
                    <span className="text-white font-mono">{entry.previewId.slice(0, 8)}</span>
                    <span className="text-gray-400">{entry.source}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {getActionBadge(entry.action, entry.success)}
                    <span className="text-gray-500 text-xs">
                      {entry.timestamp.toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};