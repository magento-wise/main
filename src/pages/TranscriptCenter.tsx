import React, { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { 
  ChevronDown, 
  ChevronUp, 
  Download, 
  RefreshCw, 
  Trash2, 
  Eye, 
  Grid3X3, 
  List, 
  Filter,
  Search,
  BarChart3,
  AlertCircle,
  CheckCircle,
  Clock
} from 'lucide-react';
import { Slider } from '@/components/ui/slider';

interface TranscriptData {
  video_id: string;
  transcript: string;
  language: string;
  source: string;
  confidence: number;
  created_at: string;
  updated_at: string;
  user_id?: string;
  channel_id?: string;
  video_title?: string;
  channel_name?: string;
  user_email?: string;
}

interface AnalyticsData {
  totalTranscripts: number;
  averageConfidence: number;
  successRate: number;
  storageUsage: number;
  sourceBreakdown: Record<string, number>;
  recentActivity: number;
}

const TranscriptCenter: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  // State management
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState<string>('all');
  const [selectedChannel, setSelectedChannel] = useState<string>('all');
  const [selectedSource, setSelectedSource] = useState<string>('all');
  const [confidenceRange, setConfidenceRange] = useState<[number, number]>([0, 100]);
  const [sortBy, setSortBy] = useState<string>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedTranscripts, setSelectedTranscripts] = useState<Set<string>>(new Set());
  const [expandedTranscripts, setExpandedTranscripts] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(50);

  // Check admin access
  const isAdmin = user?.email === 'yacov@ygl.co.il';

  // Fetch transcripts with related data
  const { data: transcripts, isLoading, error } = useQuery({
    queryKey: ['transcripts', currentPage, pageSize],
    queryFn: async (): Promise<TranscriptData[]> => {
      const offset = (currentPage - 1) * pageSize;
      
      const { data, error } = await supabase
        .from('youtube_transcript_master')
        .select(`
          *,
          youtube_org_videos!inner(
            video_id,
            title,
            channel_id,
            user_id,
            youtube_channels!inner(
              channel_id,
              title,
              customers!inner(
                user_id,
                email
              )
            )
          )
        `)
        .range(offset, offset + pageSize - 1)
        .order(sortBy, { ascending: sortOrder === 'asc' });

      if (error) throw error;

      return data?.map(item => ({
        video_id: item.video_id,
        transcript: item.transcript,
        language: item.language,
        source: item.source,
        confidence: item.confidence,
        created_at: item.created_at,
        updated_at: item.updated_at,
        user_id: item.youtube_org_videos?.user_id,
        channel_id: item.youtube_org_videos?.channel_id,
        video_title: item.youtube_org_videos?.title,
        channel_name: item.youtube_org_videos?.youtube_channels?.title,
        user_email: item.youtube_org_videos?.youtube_channels?.customers?.email
      })) || [];
    },
    enabled: isAdmin
  });

  // Fetch analytics data
  const { data: analytics } = useQuery({
    queryKey: ['transcript-analytics'],
    queryFn: async (): Promise<AnalyticsData> => {
      const { data: totalCount } = await supabase
        .from('youtube_transcript_master')
        .select('*', { count: 'exact' });

      const { data: confidenceData } = await supabase
        .from('youtube_transcript_master')
        .select('confidence, source');

      const { data: recentActivity } = await supabase
        .from('youtube_transcript_master')
        .select('created_at')
        .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

      const sourceBreakdown = confidenceData?.reduce((acc, item) => {
        acc[item.source] = (acc[item.source] || 0) + 1;
        return acc;
      }, {} as Record<string, number>) || {};

      const averageConfidence = confidenceData?.length 
        ? confidenceData.reduce((sum, item) => sum + item.confidence, 0) / confidenceData.length
        : 0;

      return {
        totalTranscripts: totalCount || 0,
        averageConfidence: Math.round(averageConfidence * 100) / 100,
        successRate: confidenceData?.length ? (confidenceData.filter(item => item.confidence > 0.6).length / confidenceData.length) * 100 : 0,
        storageUsage: totalCount ? totalCount * 0.5 : 0, // Rough estimate in MB
        sourceBreakdown,
        recentActivity: recentActivity?.length || 0
      };
    },
    enabled: isAdmin
  });

  // Filtered and sorted data
  const filteredTranscripts = useMemo(() => {
    if (!transcripts) return [];

    return transcripts.filter(transcript => {
      const matchesSearch = !searchTerm || 
        transcript.video_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        transcript.video_title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        transcript.channel_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        transcript.user_email?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesUser = selectedUser === 'all' || transcript.user_id === selectedUser;
      const matchesChannel = selectedChannel === 'all' || transcript.channel_id === selectedChannel;
      const matchesSource = selectedSource === 'all' || transcript.source === selectedSource;
      const matchesConfidence = transcript.confidence >= confidenceRange[0] / 100 && 
                               transcript.confidence <= confidenceRange[1] / 100;

      return matchesSearch && matchesUser && matchesChannel && matchesSource && matchesConfidence;
    });
  }, [transcripts, searchTerm, selectedUser, selectedChannel, selectedSource, confidenceRange]);

  // Bulk operations
  const regenerateMutation = useMutation({
    mutationFn: async (videoIds: string[]) => {
      const promises = videoIds.map(videoId =>
        supabase.functions.invoke('enhanced-transcript-extractor', {
          body: { video_id: videoId, user_id: user?.id, force_refresh: true }
        })
      );
      return Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transcripts'] });
      queryClient.invalidateQueries({ queryKey: ['transcript-analytics'] });
      toast({
        title: "Success",
        description: "Transcripts are being regenerated",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to regenerate transcripts",
        variant: "destructive",
      });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (videoIds: string[]) => {
      const { error } = await supabase
        .from('youtube_transcript_master')
        .delete()
        .in('video_id', videoIds);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transcripts'] });
      queryClient.invalidateQueries({ queryKey: ['transcript-analytics'] });
      setSelectedTranscripts(new Set());
      toast({
        title: "Success",
        description: "Transcripts deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete transcripts",
        variant: "destructive",
      });
    }
  });

  // Export to CSV
  const exportToCSV = () => {
    if (!filteredTranscripts.length) return;

    const headers = ['Video ID', 'Title', 'Channel', 'User', 'Source', 'Confidence', 'Language', 'Created At', 'Transcript'];
    const csvContent = [
      headers.join(','),
      ...filteredTranscripts.map(t => [
        t.video_id,
        `"${t.video_title || ''}"`,
        `"${t.channel_name || ''}"`,
        `"${t.user_email || ''}"`,
        t.source,
        t.confidence,
        t.language,
        t.created_at,
        `"${t.transcript.replace(/"/g, '""')}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transcripts_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Toggle transcript expansion
  const toggleTranscript = (videoId: string) => {
    const newExpanded = new Set(expandedTranscripts);
    if (newExpanded.has(videoId)) {
      newExpanded.delete(videoId);
    } else {
      newExpanded.add(videoId);
    }
    setExpandedTranscripts(newExpanded);
  };

  // Handle bulk selection
  const toggleSelection = (videoId: string) => {
    const newSelected = new Set(selectedTranscripts);
    if (newSelected.has(videoId)) {
      newSelected.delete(videoId);
    } else {
      newSelected.add(videoId);
    }
    setSelectedTranscripts(newSelected);
  };

  const selectAll = () => {
    if (selectedTranscripts.size === filteredTranscripts.length) {
      setSelectedTranscripts(new Set());
    } else {
      setSelectedTranscripts(new Set(filteredTranscripts.map(t => t.video_id)));
    }
  };

  // Access control
  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="w-96">
          <CardContent className="pt-6">
            <div className="text-center">
              <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
              <p className="text-gray-600">This page is only accessible to administrators.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading transcripts...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="w-96">
          <CardContent className="pt-6">
            <div className="text-center">
              <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h2 className="text-xl font-semibold mb-2">Error</h2>
              <p className="text-gray-600">Failed to load transcripts.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">Transcript Center</h1>
            <p className="text-gray-400 mt-1">Manage and analyze video transcripts</p>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant={viewMode === 'list' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('list')}
            >
              <List className="h-4 w-4 mr-2" />
              List
            </Button>
            <Button
              variant={viewMode === 'grid' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('grid')}
            >
              <Grid3X3 className="h-4 w-4 mr-2" />
              Grid
            </Button>
          </div>
        </div>

        {/* Analytics Panel */}
        {analytics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="bg-white/10 border-white/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400">Total Transcripts</p>
                    <p className="text-2xl font-bold text-white">{analytics.totalTranscripts}</p>
                  </div>
                  <BarChart3 className="h-8 w-8 text-blue-400" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-white/10 border-white/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400">Avg Confidence</p>
                    <p className="text-2xl font-bold text-white">{analytics.averageConfidence}%</p>
                  </div>
                  <CheckCircle className="h-8 w-8 text-green-400" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-white/10 border-white/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400">Success Rate</p>
                    <p className="text-2xl font-bold text-white">{analytics.successRate.toFixed(1)}%</p>
                  </div>
                  <AlertCircle className="h-8 w-8 text-yellow-400" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-white/10 border-white/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400">Last 24h</p>
                    <p className="text-2xl font-bold text-white">{analytics.recentActivity}</p>
                  </div>
                  <Clock className="h-8 w-8 text-purple-400" />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Filters and Actions */}
        <Card className="bg-white/10 border-white/20">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search transcripts..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-white/10 border-white/20 text-white placeholder-gray-400"
                />
              </div>
              
              <Select value={selectedSource} onValueChange={setSelectedSource}>
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue placeholder="Filter by source" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sources</SelectItem>
                  <SelectItem value="youtube_api">YouTube API</SelectItem>
                  <SelectItem value="ai_enhanced">AI Enhanced</SelectItem>
                  <SelectItem value="description">Video Description</SelectItem>
                </SelectContent>
              </Select>

              <div>
                <label className="text-sm text-gray-400 mb-2 block">Confidence Range</label>
                <Slider
                  value={confidenceRange}
                  onValueChange={setConfidenceRange}
                  max={100}
                  min={0}
                  step={5}
                  className="w-full"
                />
                <div className="text-xs text-gray-400 mt-1">
                  {confidenceRange[0]}% - {confidenceRange[1]}%
                </div>
              </div>

              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={exportToCSV}
                  disabled={!filteredTranscripts.length}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Export CSV
                </Button>
              </div>
            </div>

            {/* Bulk Actions */}
            {selectedTranscripts.size > 0 && (
              <div className="flex items-center space-x-2 pt-4 border-t border-white/20">
                <span className="text-sm text-gray-400">
                  {selectedTranscripts.size} selected
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => regenerateMutation.mutate(Array.from(selectedTranscripts))}
                  disabled={regenerateMutation.isPending}
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Regenerate
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => deleteMutation.mutate(Array.from(selectedTranscripts))}
                  disabled={deleteMutation.isPending}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Transcripts Display */}
        {viewMode === 'list' ? (
          <Card className="bg-white/10 border-white/20">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-white/20">
                    <TableHead className="text-white">
                      <input
                        type="checkbox"
                        checked={selectedTranscripts.size === filteredTranscripts.length}
                        onChange={selectAll}
                        className="rounded border-white/20"
                      />
                    </TableHead>
                    <TableHead className="text-white">Video ID</TableHead>
                    <TableHead className="text-white">Title</TableHead>
                    <TableHead className="text-white">Channel</TableHead>
                    <TableHead className="text-white">User</TableHead>
                    <TableHead className="text-white">Source</TableHead>
                    <TableHead className="text-white">Confidence</TableHead>
                    <TableHead className="text-white">Created</TableHead>
                    <TableHead className="text-white">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTranscripts.map((transcript) => (
                    <React.Fragment key={transcript.video_id}>
                      <TableRow className="border-white/20 hover:bg-white/5">
                        <TableCell>
                          <input
                            type="checkbox"
                            checked={selectedTranscripts.has(transcript.video_id)}
                            onChange={() => toggleSelection(transcript.video_id)}
                            className="rounded border-white/20"
                          />
                        </TableCell>
                        <TableCell className="text-white font-mono text-sm">
                          {transcript.video_id}
                        </TableCell>
                        <TableCell className="text-white">
                          {transcript.video_title || 'N/A'}
                        </TableCell>
                        <TableCell className="text-white">
                          {transcript.channel_name || 'N/A'}
                        </TableCell>
                        <TableCell className="text-white">
                          {transcript.user_email || 'N/A'}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {transcript.source}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <div className="w-16 bg-gray-700 rounded-full h-2">
                              <div
                                className={`h-2 rounded-full ${
                                  transcript.confidence > 0.8 ? 'bg-green-500' :
                                  transcript.confidence > 0.6 ? 'bg-yellow-500' : 'bg-red-500'
                                }`}
                                style={{ width: `${transcript.confidence * 100}%` }}
                              />
                            </div>
                            <span className="text-white text-sm">
                              {Math.round(transcript.confidence * 100)}%
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-white text-sm">
                          {new Date(transcript.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleTranscript(transcript.video_id)}
                            >
                              {expandedTranscripts.has(transcript.video_id) ? (
                                <ChevronUp className="h-4 w-4" />
                              ) : (
                                <ChevronDown className="h-4 w-4" />
                              )}
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <Eye className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent>
                                <DropdownMenuItem
                                  onClick={() => regenerateMutation.mutate([transcript.video_id])}
                                >
                                  <RefreshCw className="h-4 w-4 mr-2" />
                                  Regenerate
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => deleteMutation.mutate([transcript.video_id])}
                                  className="text-red-600"
                                >
                                  <Trash2 className="h-4 w-4 mr-2" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                      {expandedTranscripts.has(transcript.video_id) && (
                        <TableRow className="border-white/20">
                          <TableCell colSpan={9} className="p-4">
                            <div className="bg-white/5 rounded-lg p-4">
                              <h4 className="font-semibold text-white mb-2">Transcript Content</h4>
                              <div className="text-gray-300 text-sm whitespace-pre-wrap max-h-96 overflow-y-auto">
                                {transcript.transcript}
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </React.Fragment>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ) : (
          // Grid View
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTranscripts.map((transcript) => (
              <Card key={transcript.video_id} className="bg-white/10 border-white/20">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="font-semibold text-white text-sm truncate">
                        {transcript.video_title || transcript.video_id}
                      </h3>
                      <p className="text-gray-400 text-xs">{transcript.channel_name}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={selectedTranscripts.has(transcript.video_id)}
                      onChange={() => toggleSelection(transcript.video_id)}
                      className="rounded border-white/20 ml-2"
                    />
                  </div>
                  
                  <div className="space-y-2 mb-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-400">Confidence:</span>
                      <span className="text-white">{Math.round(transcript.confidence * 100)}%</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-1">
                      <div
                        className={`h-1 rounded-full ${
                          transcript.confidence > 0.8 ? 'bg-green-500' :
                          transcript.confidence > 0.6 ? 'bg-yellow-500' : 'bg-red-500'
                        }`}
                        style={{ width: `${transcript.confidence * 100}%` }}
                      />
                    </div>
                  </div>

                  <div className="text-xs text-gray-400 mb-3">
                    <div>Source: {transcript.source}</div>
                    <div>Language: {transcript.language}</div>
                    <div>Created: {new Date(transcript.created_at).toLocaleDateString()}</div>
                  </div>

                  <div className="text-gray-300 text-sm line-clamp-3 mb-3">
                    {transcript.transcript.substring(0, 200)}
                    {transcript.transcript.length > 200 && '...'}
                  </div>

                  <div className="flex items-center justify-between">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleTranscript(transcript.video_id)}
                    >
                      {expandedTranscripts.has(transcript.video_id) ? 'Show Less' : 'Show More'}
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem
                          onClick={() => regenerateMutation.mutate([transcript.video_id])}
                        >
                          <RefreshCw className="h-4 w-4 mr-2" />
                          Regenerate
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => deleteMutation.mutate([transcript.video_id])}
                          className="text-red-600"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  {expandedTranscripts.has(transcript.video_id) && (
                    <div className="mt-3 pt-3 border-t border-white/20">
                      <div className="text-gray-300 text-sm whitespace-pre-wrap max-h-48 overflow-y-auto">
                        {transcript.transcript}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Pagination */}
        {filteredTranscripts.length > 0 && (
          <div className="flex items-center justify-between">
            <p className="text-gray-400 text-sm">
              Showing {filteredTranscripts.length} of {analytics?.totalTranscripts || 0} transcripts
            </p>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <span className="text-white text-sm">Page {currentPage}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(currentPage + 1)}
                disabled={filteredTranscripts.length < pageSize}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TranscriptCenter;
