import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { APICallLogger, APICallLog } from '@/services/APICallLogger';
import { Search, Filter, Download, Eye, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

interface CallSourceStats {
  function_name: string;
  endpoint: string;
  total_calls: number;
  total_quota: number;
  success_rate: number;
  avg_response_time: number;
  recent_calls: APICallLog[];
}

export const CallSourceAnalyzer: React.FC = () => {
  const [sourceStats, setSourceStats] = useState<CallSourceStats[]>([]);
  const [filteredStats, setFilteredStats] = useState<CallSourceStats[]>([]);
  const [selectedSource, setSelectedSource] = useState<CallSourceStats | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [endpointFilter, setEndpointFilter] = useState<string>('all');
  const [successFilter, setSuccessFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  const logger = APICallLogger.getInstance();

  const loadCallSourceData = async () => {
    setLoading(true);
    try {
      // Get call history for the last 24 hours
      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const callHistory = await logger.getCallHistory({
        startDate: yesterday,
        limit: 1000
      });

      // Group by function name and endpoint
      const sourceMap = new Map<string, {
        calls: APICallLog[];
        total_quota: number;
        successful_calls: number;
        total_response_time: number;
      }>();

      callHistory.forEach(call => {
        const key = `${call.function_name}:${call.endpoint}`;
        if (!sourceMap.has(key)) {
          sourceMap.set(key, {
            calls: [],
            total_quota: 0,
            successful_calls: 0,
            total_response_time: 0
          });
        }

        const source = sourceMap.get(key)!;
        source.calls.push(call);
        source.total_quota += call.quota_cost;
        if (call.success) source.successful_calls++;
        if (call.response_time_ms) source.total_response_time += call.response_time_ms;
      });

      // Convert to stats array
      const stats: CallSourceStats[] = Array.from(sourceMap.entries()).map(([key, data]) => {
        const [function_name, endpoint] = key.split(':');
        return {
          function_name,
          endpoint,
          total_calls: data.calls.length,
          total_quota: data.total_quota,
          success_rate: data.calls.length > 0 ? (data.successful_calls / data.calls.length) * 100 : 0,
          avg_response_time: data.calls.length > 0 ? data.total_response_time / data.calls.length : 0,
          recent_calls: data.calls.slice(-10) // Last 10 calls
        };
      });

      // Sort by total quota usage
      stats.sort((a, b) => b.total_quota - a.total_quota);

      setSourceStats(stats);
      setFilteredStats(stats);
    } catch (error) {
      console.error('Failed to load call source data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCallSourceData();
  }, []);

  useEffect(() => {
    let filtered = sourceStats;

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(stat => 
        stat.function_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        stat.endpoint.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply endpoint filter
    if (endpointFilter !== 'all') {
      filtered = filtered.filter(stat => stat.endpoint === endpointFilter);
    }

    // Apply success filter
    if (successFilter !== 'all') {
      if (successFilter === 'success') {
        filtered = filtered.filter(stat => stat.success_rate >= 95);
      } else if (successFilter === 'issues') {
        filtered = filtered.filter(stat => stat.success_rate < 95);
      }
    }

    setFilteredStats(filtered);
  }, [sourceStats, searchTerm, endpointFilter, successFilter]);

  const getUniqueEndpoints = () => {
    const endpoints = new Set(sourceStats.map(stat => stat.endpoint));
    return Array.from(endpoints);
  };

  const exportData = () => {
    const csvContent = [
      ['Function Name', 'Endpoint', 'Total Calls', 'Total Quota', 'Success Rate', 'Avg Response Time'],
      ...filteredStats.map(stat => [
        stat.function_name,
        stat.endpoint,
        stat.total_calls.toString(),
        stat.total_quota.toString(),
        `${stat.success_rate.toFixed(2)}%`,
        `${stat.avg_response_time.toFixed(0)}ms`
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `youtube-api-call-sources-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getSuccessRateColor = (rate: number) => {
    if (rate >= 95) return 'text-green-600 bg-green-100';
    if (rate >= 80) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        <span className="ml-2 text-gray-600">Analyzing call sources...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Call Source Analysis</span>
            <Button onClick={exportData} variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-64">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by function name or endpoint..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={endpointFilter} onValueChange={setEndpointFilter}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter by endpoint" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Endpoints</SelectItem>
                {getUniqueEndpoints().map(endpoint => (
                  <SelectItem key={endpoint} value={endpoint}>{endpoint}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={successFilter} onValueChange={setSuccessFilter}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter by success rate" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Success Rates</SelectItem>
                <SelectItem value="success">High Success (≥95%)</SelectItem>
                <SelectItem value="issues">Has Issues (&lt;95%)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Source Stats Table */}
      <Card>
        <CardHeader>
          <CardTitle>API Call Sources ({filteredStats.length} sources)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {filteredStats.map((stat, index) => (
              <div 
                key={`${stat.function_name}:${stat.endpoint}`}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors"
                onClick={() => setSelectedSource(stat)}
              >
                <div className="flex-1">
                  <div className="flex items-center space-x-3">
                    <h4 className="font-medium text-gray-900">{stat.function_name}</h4>
                    <Badge variant="outline">{stat.endpoint}</Badge>
                    {stat.success_rate < 95 && (
                      <AlertCircle className="h-4 w-4 text-red-500" />
                    )}
                  </div>
                  <div className="flex items-center space-x-6 mt-2 text-sm text-gray-600">
                    <span>{stat.total_calls} calls</span>
                    <span>{stat.total_quota} quota</span>
                    <span className={`px-2 py-1 rounded-full text-xs ${getSuccessRateColor(stat.success_rate)}`}>
                      {stat.success_rate.toFixed(1)}% success
                    </span>
                    <span>{stat.avg_response_time.toFixed(0)}ms avg</span>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-32 bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-500 h-2 rounded-full" 
                      style={{ 
                        width: `${Math.min((stat.total_quota / Math.max(...filteredStats.map(s => s.total_quota))) * 100, 100)}%` 
                      }}
                    />
                  </div>
                  <Button variant="ghost" size="sm">
                    <Eye className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Detailed View Modal */}
      {selectedSource && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Detailed View: {selectedSource.function_name}</span>
              <Button variant="ghost" onClick={() => setSelectedSource(null)}>
                ×
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-3 bg-blue-50 rounded-lg">
                  <p className="text-2xl font-bold text-blue-600">{selectedSource.total_calls}</p>
                  <p className="text-sm text-gray-600">Total Calls</p>
                </div>
                <div className="text-center p-3 bg-purple-50 rounded-lg">
                  <p className="text-2xl font-bold text-purple-600">{selectedSource.total_quota}</p>
                  <p className="text-sm text-gray-600">Quota Used</p>
                </div>
                <div className="text-center p-3 bg-green-50 rounded-lg">
                  <p className="text-2xl font-bold text-green-600">{selectedSource.success_rate.toFixed(1)}%</p>
                  <p className="text-sm text-gray-600">Success Rate</p>
                </div>
                <div className="text-center p-3 bg-orange-50 rounded-lg">
                  <p className="text-2xl font-bold text-orange-600">{selectedSource.avg_response_time.toFixed(0)}ms</p>
                  <p className="text-sm text-gray-600">Avg Response</p>
                </div>
              </div>

              <div>
                <h4 className="font-medium mb-3">Recent Calls</h4>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {selectedSource.recent_calls.map((call, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-white border rounded">
                      <div className="flex items-center space-x-3">
                        <Badge variant={call.success ? "default" : "destructive"}>
                          {call.success ? 'Success' : 'Failed'}
                        </Badge>
                        <span className="text-sm text-gray-600">
                          {call.timestamp ? format(new Date(call.timestamp), 'HH:mm:ss') : 'Unknown time'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3 text-sm text-gray-600">
                        <span>{call.quota_cost} quota</span>
                        <span>{call.response_time_ms || 0}ms</span>
                        {call.status_code && <span>HTTP {call.status_code}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};