import React, { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Loader2, Search, Filter, Download, ChevronUp, ChevronDown, ChevronsUpDown, ChevronRight } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { 
  fetchUserReportsAlternative, 
  UserReportData, 
  YouTubeChannelData,
  ReportsFilters, 
  ReportsPagination, 
  ReportsSort 
} from '@/api/reports/users';

interface ReportsTabProps {}

const ReportsTab: React.FC<ReportsTabProps> = () => {
  // State management - ALL HOOKS MUST BE AT THE TOP
  const [filters, setFilters] = useState<ReportsFilters>({});
  const [pagination, setPagination] = useState<ReportsPagination>({ page: 1, limit: 50 });
  const [sort, setSort] = useState<ReportsSort>({ column: 'last_active', direction: 'desc' });
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: searchTerm || undefined }));
      setPagination(prev => ({ ...prev, page: 1 })); // Reset to first page on search
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch data
  const { 
    data: reportsData, 
    isLoading, 
    error, 
    refetch 
  } = useQuery({
    queryKey: ['userReports', filters, pagination, sort],
    queryFn: () => fetchUserReportsAlternative(filters, pagination, sort),
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Calculate summary statistics - MOVED BEFORE ANY CONDITIONAL RETURNS
  const summaryStats = useMemo(() => {
    if (!reportsData?.data) return null;
    
    const data = reportsData.data;
    return {
      totalUsers: data.length,
      activeUsers: data.filter(u => u.status.toLowerCase() === 'active').length,
      premiumUsers: data.filter(u => u.plan_type.toLowerCase() === 'premium').length,
      totalChannels: data.filter(u => u.youtube_channel !== 'No channel').length,
      totalSubscribers: data.reduce((sum, u) => sum + u.subscriber_count, 0),
      totalContent: data.reduce((sum, u) => sum + u.content_generated, 0),
    };
  }, [reportsData?.data]);

  // Handle sorting
  const handleSort = (column: keyof UserReportData) => {
    setSort(prev => ({
      column,
      direction: prev.column === column && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  // Handle filter changes
  const handleFilterChange = (key: keyof ReportsFilters, value: string | number | undefined) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 })); // Reset to first page on filter change
  };

  // Handle pagination
  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  const handleLimitChange = (newLimit: number) => {
    setPagination({ page: 1, limit: newLimit });
  };

  // Handle row expansion
  const toggleRowExpansion = (userId: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(userId)) {
      newExpanded.delete(userId);
    } else {
      newExpanded.add(userId);
    }
    setExpandedRows(newExpanded);
  };

  // Export functionality
  const handleExport = () => {
    if (!reportsData?.data) return;
    
    const csvContent = [
      // Header
      ['User Name', 'User ID', 'Email', 'YouTube Channel', 'Subscriber Count', 'Content Generated', 'Last Active', 'Plan Type', 'Status', 'Created Date', 'Total Usage'].join(','),
      // Data rows
      ...reportsData.data.map(row => [
        `"${row.user_name}"`,
        row.user_id,
        `"${row.email}"`,
        `"${row.youtube_channel}"`,
        row.subscriber_count,
        row.content_generated,
        row.last_active,
        row.plan_type,
        row.status,
        row.created_date,
        row.total_usage
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `user-reports-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    
    toast({
      title: "Export Complete",
      description: "User reports have been exported to CSV"
    });
  };

  // Render sort icon
  const renderSortIcon = (column: keyof UserReportData) => {
    if (sort.column !== column) {
      return <ChevronsUpDown className="w-4 h-4 ml-1 text-gray-400" />;
    }
    return sort.direction === 'asc' 
      ? <ChevronUp className="w-4 h-4 ml-1 text-purple-400" />
      : <ChevronDown className="w-4 h-4 ml-1 text-purple-400" />;
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Format number
  const formatNumber = (num: number) => {
    return num.toLocaleString();
  };

  // Get status badge color
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'inactive': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'setup': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  // Get plan badge color
  const getPlanColor = (plan: string) => {
    switch (plan.toLowerCase()) {
      case 'free': return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      case 'premium': return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  // CONDITIONAL RETURNS MOVED TO THE END AFTER ALL HOOKS
  if (error) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6">
          <div className="text-center text-red-400">
            <p>Error loading reports: {(error as Error).message}</p>
            <Button onClick={() => refetch()} className="mt-4 bg-purple-600 hover:bg-purple-700">
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Statistics */}
      {summaryStats && (
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-white">{summaryStats.totalUsers}</div>
              <div className="text-sm text-gray-400">Total Users</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-400">{summaryStats.activeUsers}</div>
              <div className="text-sm text-gray-400">Active Users</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-purple-400">{summaryStats.premiumUsers}</div>
              <div className="text-sm text-gray-400">Premium Users</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-400">{summaryStats.totalChannels}</div>
              <div className="text-sm text-gray-400">YouTube Channels</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-yellow-400">{formatNumber(summaryStats.totalSubscribers)}</div>
              <div className="text-sm text-gray-400">Total Subscribers</div>
            </CardContent>
          </Card>
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-orange-400">{formatNumber(summaryStats.totalContent)}</div>
              <div className="text-sm text-gray-400">Content Generated</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters and Controls */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center justify-between">
            <span>User Reports</span>
            <Button 
              onClick={handleExport} 
              variant="outline" 
              size="sm"
              disabled={!reportsData?.data?.length}
              className="text-white border-white/20 hover:bg-white/10"
            >
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search and Basic Filters */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search users, emails, channels..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-white/10 border-white/20 text-white placeholder-gray-400"
              />
            </div>
            
            <Select value={filters.plan_type || 'all'} onValueChange={(value) => handleFilterChange('plan_type', value === 'all' ? undefined : value)}>
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue placeholder="All Plans" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Plans</SelectItem>
                <SelectItem value="free">Free</SelectItem>
                <SelectItem value="premium">Premium</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filters.status || 'all'} onValueChange={(value) => handleFilterChange('status', value === 'all' ? undefined : value)}>
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="setup">Setup</SelectItem>
              </SelectContent>
            </Select>

            <Select value={pagination.limit.toString()} onValueChange={(value) => handleLimitChange(parseInt(value))}>
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="25">25 per page</SelectItem>
                <SelectItem value="50">50 per page</SelectItem>
                <SelectItem value="100">100 per page</SelectItem>
                <SelectItem value="500">500 per page</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Advanced Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-white/10">
            <div className="space-y-2">
              <label className="text-sm text-gray-300">Date Range</label>
              <div className="flex gap-2">
                <Input
                  type="date"
                  value={filters.date_from || ''}
                  onChange={(e) => handleFilterChange('date_from', e.target.value || undefined)}
                  className="bg-white/10 border-white/20 text-white"
                />
                <Input
                  type="date"
                  value={filters.date_to || ''}
                  onChange={(e) => handleFilterChange('date_to', e.target.value || undefined)}
                  className="bg-white/10 border-white/20 text-white"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm text-gray-300">Subscriber Range</label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="Min"
                  value={filters.subscriber_min || ''}
                  onChange={(e) => handleFilterChange('subscriber_min', e.target.value ? parseInt(e.target.value) : undefined)}
                  className="bg-white/10 border-white/20 text-white"
                />
                <Input
                  type="number"
                  placeholder="Max"
                  value={filters.subscriber_max || ''}
                  onChange={(e) => handleFilterChange('subscriber_max', e.target.value ? parseInt(e.target.value) : undefined)}
                  className="bg-white/10 border-white/20 text-white"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm text-gray-300">Content Range</label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="Min"
                  value={filters.content_min || ''}
                  onChange={(e) => handleFilterChange('content_min', e.target.value ? parseInt(e.target.value) : undefined)}
                  className="bg-white/10 border-white/20 text-white"
                />
                <Input
                  type="number"
                  placeholder="Max"
                  value={filters.content_max || ''}
                  onChange={(e) => handleFilterChange('content_max', e.target.value ? parseInt(e.target.value) : undefined)}
                  className="bg-white/10 border-white/20 text-white"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Data Table */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
              <span className="ml-2 text-white">Loading reports...</span>
            </div>
          ) : !reportsData?.data?.length ? (
            <div className="text-center p-8 text-gray-400">
              <Filter className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No users found matching your criteria</p>
            </div>
          ) : (
            <>
              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-white/5 border-b border-white/10">
                    <tr>
                      {[
                        { key: 'user_name', label: 'User Name' },
                        { key: 'user_id', label: 'User ID' },
                        { key: 'email', label: 'Email' },
                        { key: 'youtube_channel', label: 'YouTube Channel' },
                        { key: 'subscriber_count', label: 'Subscribers' },
                        { key: 'content_generated', label: 'Content' },
                        { key: 'last_active', label: 'Last Active' },
                        { key: 'plan_type', label: 'Plan' },
                        { key: 'status', label: 'Status' },
                        { key: 'created_date', label: 'Created' },
                        { key: 'total_usage', label: 'Usage' },
                      ].map(({ key, label }) => (
                        <th 
                          key={key}
                          className="px-4 py-3 text-left text-white font-medium cursor-pointer hover:bg-white/5 transition-colors"
                          onClick={() => handleSort(key as keyof UserReportData)}
                        >
                          <div className="flex items-center">
                            {label}
                            {renderSortIcon(key as keyof UserReportData)}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {reportsData.data.map((user, index) => (
                      <React.Fragment key={user.user_id}>
                        {/* Main user row */}
                        <tr 
                          className={`border-b border-white/5 hover:bg-white/5 transition-colors ${
                            index % 2 === 0 ? 'bg-white/2' : ''
                          }`}
                        >
                          <td className="px-4 py-3 text-white font-medium">
                            <div className="flex items-center">
                              {user.channels && user.channels.length > 1 && (
                                <button
                                  onClick={() => toggleRowExpansion(user.user_id)}
                                  className="mr-2 p-1 hover:bg-white/10 rounded transition-colors"
                                >
                                  {expandedRows.has(user.user_id) ? (
                                    <ChevronDown className="w-4 h-4 text-gray-400" />
                                  ) : (
                                    <ChevronRight className="w-4 h-4 text-gray-400" />
                                  )}
                                </button>
                              )}
                              {user.user_name}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-gray-300 font-mono text-sm">{user.user_id.slice(0, 8)}...</td>
                          <td className="px-4 py-3 text-gray-300">{user.email}</td>
                          <td className="px-4 py-3 text-gray-300">
                            <div className="flex items-center">
                              <span>{user.youtube_channel}</span>
                              {user.channels && user.channels.length > 1 && (
                                <Badge className="ml-2 bg-blue-500/20 text-blue-400 border-blue-500/30 text-xs">
                                  {user.channels.length}
                                </Badge>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-white">{formatNumber(user.subscriber_count)}</td>
                          <td className="px-4 py-3 text-white">{formatNumber(user.content_generated)}</td>
                          <td className="px-4 py-3 text-gray-300">{formatDate(user.last_active)}</td>
                          <td className="px-4 py-3">
                            <Badge className={getPlanColor(user.plan_type)}>
                              {user.plan_type}
                            </Badge>
                          </td>
                          <td className="px-4 py-3">
                            <Badge className={getStatusColor(user.status)}>
                              {user.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-gray-300">{formatDate(user.created_date)}</td>
                          <td className="px-4 py-3 text-white">{formatNumber(user.total_usage)}</td>
                        </tr>

                        {/* Expanded channels rows */}
                        {expandedRows.has(user.user_id) && user.channels && user.channels.map((channel, channelIndex) => (
                          <tr 
                            key={`${user.user_id}-channel-${channelIndex}`}
                            className="bg-white/3 border-b border-white/5"
                          >
                            <td className="px-4 py-2 text-gray-400 text-sm pl-12">
                              <div className="flex items-center">
                                <div className="w-2 h-2 bg-purple-400 rounded-full mr-2"></div>
                                Channel {channelIndex + 1}
                              </div>
                            </td>
                            <td className="px-4 py-2 text-gray-500 text-sm">-</td>
                            <td className="px-4 py-2 text-gray-500 text-sm">-</td>
                            <td className="px-4 py-2 text-gray-300 text-sm font-medium">
                              {channel.channel_name}
                              {!channel.active_status && (
                                <Badge className="ml-2 bg-red-500/20 text-red-400 border-red-500/30 text-xs">
                                  Inactive
                                </Badge>
                              )}
                            </td>
                            <td className="px-4 py-2 text-gray-300 text-sm">
                              {formatNumber(channel.subscriber_count || 0)}
                            </td>
                            <td className="px-4 py-2 text-gray-500 text-sm">-</td>
                            <td className="px-4 py-2 text-gray-500 text-sm">-</td>
                            <td className="px-4 py-2 text-gray-500 text-sm">-</td>
                            <td className="px-4 py-2 text-gray-500 text-sm">-</td>
                            <td className="px-4 py-2 text-gray-500 text-sm">-</td>
                            <td className="px-4 py-2 text-gray-500 text-sm">-</td>
                          </tr>
                        ))}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between p-4 border-t border-white/10">
                <div className="text-sm text-gray-400">
                  Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, reportsData.total)} of {reportsData.total} results
                </div>
                
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(1)}
                    disabled={pagination.page === 1}
                    className="text-white border-white/20 hover:bg-white/10"
                  >
                    First
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page === 1}
                    className="text-white border-white/20 hover:bg-white/10"
                  >
                    Previous
                  </Button>
                  
                  <span className="text-white px-3 py-1 bg-white/10 rounded">
                    Page {pagination.page} of {reportsData.totalPages}
                  </span>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={pagination.page === reportsData.totalPages}
                    className="text-white border-white/20 hover:bg-white/10"
                  >
                    Next
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(reportsData.totalPages)}
                    disabled={pagination.page === reportsData.totalPages}
                    className="text-white border-white/20 hover:bg-white/10"
                  >
                    Last
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ReportsTab;