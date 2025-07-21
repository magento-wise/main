import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  Activity,
  Calendar,
  Eye
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface JobHistoryEntry {
  id: string;
  job_type: string;
  status: string;
  started_at: string;
  completed_at: string | null;
  duration_ms: number | null;
  error_message: string | null;
  result_data: any;
  created_at: string;
}

const JobHistory = () => {
  const { user } = useAuth();
  const [history, setHistory] = useState<JobHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedEntry, setSelectedEntry] = useState<JobHistoryEntry | null>(null);

  useEffect(() => {
    if (user) {
      loadJobHistory();
    }
  }, [user]);

  const loadJobHistory = async () => {
    try {
      setLoading(true);

      const { data: historyData, error } = await supabase
        .from('job_history')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;

      setHistory(historyData || []);

    } catch (error) {
      console.error('Error loading job history:', error);
      toast({
        title: "Error",
        description: "Failed to load job history",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredHistory = history.filter(entry => {
    const matchesSearch = !searchQuery || 
      entry.job_type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (entry.error_message && entry.error_message.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus = statusFilter === 'all' || entry.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="w-4 h-4 text-green-400" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-400" />;
      case 'running':
        return <RefreshCw className="w-4 h-4 text-blue-400 animate-spin" />;
      default:
        return <Clock className="w-4 h-4 text-yellow-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      completed: 'bg-green-500/20 text-green-300 border-green-500/30',
      failed: 'bg-red-500/20 text-red-300 border-red-500/30',
      running: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
      pending: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30'
    };
    return colors[status as keyof typeof colors] || colors.pending;
  };

  const formatDuration = (ms: number | null) => {
    if (!ms) return 'N/A';
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}m`;
  };

  const getJobTypeDisplay = (jobType: string) => {
    return jobType.replace('_', ' ').split(' ').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  if (loading) {
    return (
      <Card className="bg-gray-800/50 border-gray-700">
        <CardContent className="p-8">
          <div className="flex items-center justify-center">
            <RefreshCw className="w-6 h-6 animate-spin mr-2 text-white" />
            <span className="text-white">Loading job history...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header and Filters */}
      <Card className="bg-gray-800/50 border-gray-700">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-white">Job History</CardTitle>
              <CardDescription className="text-gray-400">
                View execution history and results of all automation jobs
              </CardDescription>
            </div>
            <Button onClick={loadJobHistory} className="bg-blue-600 hover:bg-blue-700">
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 mb-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
              <Input
                placeholder="Search job history..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-gray-700 border-gray-600 text-white"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48 bg-gray-700 border-gray-600 text-white">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-700 border-gray-600">
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
                <SelectItem value="running">Running</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Stats Summary */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="bg-gray-700/50 p-4 rounded-lg">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-blue-400" />
                <div>
                  <p className="text-sm text-gray-400">Total Jobs</p>
                  <p className="text-2xl font-bold text-white">{history.length}</p>
                </div>
              </div>
            </div>
            <div className="bg-gray-700/50 p-4 rounded-lg">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-400" />
                <div>
                  <p className="text-sm text-gray-400">Completed</p>
                  <p className="text-2xl font-bold text-green-400">
                    {history.filter(h => h.status === 'completed').length}
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-gray-700/50 p-4 rounded-lg">
              <div className="flex items-center gap-2">
                <XCircle className="w-5 h-5 text-red-400" />
                <div>
                  <p className="text-sm text-gray-400">Failed</p>
                  <p className="text-2xl font-bold text-red-400">
                    {history.filter(h => h.status === 'failed').length}
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-gray-700/50 p-4 rounded-lg">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-yellow-400" />
                <div>
                  <p className="text-sm text-gray-400">Avg Duration</p>
                  <p className="text-2xl font-bold text-yellow-400">
                    {formatDuration(
                      history.filter(h => h.duration_ms).reduce((sum, h) => sum + (h.duration_ms || 0), 0) / 
                      Math.max(history.filter(h => h.duration_ms).length, 1)
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* History Table */}
      <Card className="bg-gray-800/50 border-gray-700">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-700/50">
                <tr>
                  <th className="text-left p-4 text-gray-300 font-medium">Job Type</th>
                  <th className="text-left p-4 text-gray-300 font-medium">Status</th>
                  <th className="text-left p-4 text-gray-300 font-medium">Started</th>
                  <th className="text-left p-4 text-gray-300 font-medium">Duration</th>
                  <th className="text-left p-4 text-gray-300 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.map((entry) => (
                  <tr key={entry.id} className="border-t border-gray-700 hover:bg-gray-700/25">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        {getStatusIcon(entry.status)}
                        <div>
                          <p className="font-medium text-white">{getJobTypeDisplay(entry.job_type)}</p>
                          <p className="text-sm text-gray-400">{entry.job_type}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <Badge className={getStatusBadge(entry.status)}>
                        {entry.status}
                      </Badge>
                    </td>
                    <td className="p-4">
                      <div className="text-sm">
                        <p className="text-white">{new Date(entry.started_at).toLocaleDateString()}</p>
                        <p className="text-gray-400">{new Date(entry.started_at).toLocaleTimeString()}</p>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="text-white">{formatDuration(entry.duration_ms)}</span>
                    </td>
                    <td className="p-4">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedEntry(entry)}
                        className="border-gray-600 text-gray-300 hover:bg-gray-700"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredHistory.length === 0 && (
              <div className="text-center py-12">
                <Activity className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-400">No job history found</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Job Details Modal */}
      {selectedEntry && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <Card className="bg-gray-800 border-gray-700 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="text-white">Job Details</CardTitle>
                <Button variant="ghost" onClick={() => setSelectedEntry(null)}>×</Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-400">Job Type</p>
                  <p className="text-white">{getJobTypeDisplay(selectedEntry.job_type)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-400">Status</p>
                  <Badge className={getStatusBadge(selectedEntry.status)}>
                    {selectedEntry.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-gray-400">Started</p>
                  <p className="text-white">{new Date(selectedEntry.started_at).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-400">Duration</p>
                  <p className="text-white">{formatDuration(selectedEntry.duration_ms)}</p>
                </div>
              </div>

              {selectedEntry.error_message && (
                <div>
                  <p className="text-sm text-gray-400 mb-2">Error Message</p>
                  <div className="bg-red-900/20 border border-red-500/30 rounded p-3">
                    <p className="text-red-300 text-sm">{selectedEntry.error_message}</p>
                  </div>
                </div>
              )}

              {selectedEntry.result_data && (
                <div>
                  <p className="text-sm text-gray-400 mb-2">Result Data</p>
                  <div className="bg-gray-700/50 rounded p-3">
                    <pre className="text-sm text-gray-300 overflow-x-auto">
                      {JSON.stringify(selectedEntry.result_data, null, 2)}
                    </pre>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default JobHistory;