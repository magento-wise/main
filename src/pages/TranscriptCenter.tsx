import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '../components/ui/table';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../components/ui/dropdown-menu';
import { Slider } from '../components/ui/slider';
import { 
  FileText, 
  Download, 
  RefreshCw, 
  Trash2, 
  Search, 
  Filter, 
  Grid, 
  List, 
  Eye,
  BarChart3,
  Calendar,
  User,
  Hash
} from 'lucide-react';
import { toast } from '../hooks/use-toast';

interface Transcript {
  id: string;
  video_id: string;
  transcript: string;
  source: string;
  language: string;
  confidence: number;
  created_at: string;
  updated_at: string;
  user_id: string;
  channel_id?: string;
  video_title?: string;
  channel_name?: string;
  user_email?: string;
}

interface Analytics {
  totalTranscripts: number;
  successRate: number;
  avgConfidence: number;
  avgProcessingTime: number;
  storageUsage: number;
  bySource: Record<string, number>;
  byLanguage: Record<string, number>;
}

const TranscriptCenter: React.FC = () => {
  const { user } = useAuth();
  const [transcripts, setTranscripts] = useState<Transcript[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [searchTerm, setSearchTerm] = useState('');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [confidenceRange, setConfidenceRange] = useState<[number, number]>([0, 100]);
  const [sortBy, setSortBy] = useState<'date' | 'user' | 'channel' | 'confidence'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedTranscripts, setSelectedTranscripts] = useState<string[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [expandedTranscript, setExpandedTranscript] = useState<string | null>(null);
  const [fixingTranscripts, setFixingTranscripts] = useState(false);

  // Admin-only access check
  if (user?.email !== 'yacov@ygl.co.il') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold text-white mb-6">Access Denied</h1>
          <p className="text-white">This page is only accessible to administrators.</p>
        </div>
      </div>
    );
  }

  useEffect(() => {
    fetchTranscripts();
    fetchAnalytics();
  }, []);

  const fetchTranscripts = async () => {
    try {
      setLoading(true);
      
      console.log('🔍 Fetching transcripts...');
      
      // First, let's check what's in the transcript table
      const { data: rawData, error: rawError } = await supabase
        .from('youtube_transcript_master')
        .select('*')
        .not('transcript', 'is', null)
        .not('transcript', 'eq', '');
      
      console.log('🔍 Raw transcript data:', rawData);
      console.log('🔍 Raw transcript count:', rawData?.length || 0);
      
      if (rawError) {
        console.error('Raw data error:', rawError);
        throw rawError;
      }
      
      // Try a simpler query without complex joins
      console.log('🔍 Trying filtered query...');
      const { data: simpleJoinData, error: simpleJoinError } = await supabase
        .from('youtube_transcript_master')
        .select('*')
        .not('transcript', 'is', null)
        .not('transcript', 'eq', '')
        .not('transcript', 'like', '%temporary transcript%')
        .not('transcript', 'like', '%Video content analysis%');

      console.log('🔍 Simple join data:', simpleJoinData);
      console.log('🔍 Simple join error:', simpleJoinError);

      if (!simpleJoinError && simpleJoinData) {
        console.log('🔍 Using filtered data...');
        const processedData: Transcript[] = simpleJoinData?.map((item: any) => ({
          id: item.id,
          video_id: item.video_id,
          transcript: item.transcript,
          source: item.source,
          language: item.language,
          confidence: item.confidence || 0,
          created_at: item.created_at,
          updated_at: item.updated_at,
          user_id: item.user_id,
          channel_id: null,
          video_title: `Video ${item.video_id}`,
          channel_name: 'Unknown',
          user_email: 'Unknown'
        })) || [];
        
        console.log('🔍 Processed data (filtered):', processedData);
        setTranscripts(processedData);
        return;
      }

      // Fallback to simple query if all joins fail
      console.log('🔍 Falling back to simple query...');
      const processedData: Transcript[] = rawData?.map((item: any) => ({
        id: item.id,
        video_id: item.video_id,
        transcript: item.transcript,
        source: item.source,
        language: item.language,
        confidence: item.confidence || 0,
        created_at: item.created_at,
        updated_at: item.updated_at,
        user_id: item.user_id,
        channel_id: null,
        video_title: null,
        channel_name: null,
        user_email: null
      })) || [];
      
      console.log('🔍 Processed data (fallback):', processedData);
      setTranscripts(processedData);
    } catch (error) {
      console.error('Error fetching transcripts:', error);
      toast({
        title: "Error",
        description: "Failed to fetch transcripts",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const { data, error } = await supabase
        .from('youtube_transcript_master')
        .select('*')
        .not('transcript', 'is', null)
        .not('transcript', 'eq', '');

      if (error) throw error;

      const totalTranscripts = data?.length || 0;
      const avgConfidence = data?.reduce((sum, item) => sum + (item.confidence || 0), 0) / totalTranscripts || 0;
      
      const bySource = data?.reduce((acc, item) => {
        acc[item.source] = (acc[item.source] || 0) + 1;
        return acc;
      }, {} as Record<string, number>) || {};

      const byLanguage = data?.reduce((acc, item) => {
        acc[item.language || 'unknown'] = (acc[item.language || 'unknown'] || 0) + 1;
        return acc;
      }, {} as Record<string, number>) || {};

      setAnalytics({
        totalTranscripts,
        successRate: 85, // Placeholder - would need to calculate from processing logs
        avgConfidence,
        avgProcessingTime: 2.5, // Placeholder - would need to calculate from processing logs
        storageUsage: totalTranscripts * 0.5, // Rough estimate in MB
        bySource,
        byLanguage
      });
    } catch (error) {
      console.error('Error fetching analytics:', error);
    }
  };

  const fixTranscripts = async () => {
    if (!user) return;
    
    setFixingTranscripts(true);
    try {
      console.log('🔧 Starting transcript fix process...');
      
      // Get videos with placeholder transcripts
      const { data: placeholderTranscripts, error: queryError } = await supabase
        .from('youtube_transcript_master')
        .select('video_id')
        .or('transcript.like.%temporary transcript%,transcript.like.%Video content analysis%')
        .limit(5); // Start with first 5 for testing
      
      if (queryError) {
        console.error('❌ Error finding placeholder transcripts:', queryError);
        toast({
          title: "Error",
          description: "Failed to find transcripts to fix",
          variant: "destructive"
        });
        return;
      }
      
      if (!placeholderTranscripts || placeholderTranscripts.length === 0) {
        toast({
          title: "No transcripts to fix",
          description: "All transcripts appear to be valid",
          variant: "default"
        });
        return;
      }
      
      console.log(`🔧 Found ${placeholderTranscripts.length} transcripts to fix`);
      
      let successCount = 0;
      let errorCount = 0;
      
      for (const transcript of placeholderTranscripts) {
        try {
          console.log(`🔧 Fixing transcript for video: ${transcript.video_id}`);
          
          const { data, error } = await supabase.functions.invoke('fix-transcript-extraction', {
            body: {
              video_id: transcript.video_id,
              user_id: user.id,
              force_refresh: true
            }
          });
          
          if (error) {
            console.error(`❌ Error fixing transcript for ${transcript.video_id}:`, error);
            errorCount++;
            continue;
          }
          
          if (data?.success) {
            console.log(`✅ Successfully fixed transcript for ${transcript.video_id}`);
            successCount++;
          } else {
            console.log(`⚠️ Failed to fix transcript for ${transcript.video_id}: ${data?.error}`);
            errorCount++;
          }
          
          // Add delay to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 1000));
          
        } catch (error) {
          console.error(`❌ Exception fixing transcript for ${transcript.video_id}:`, error);
          errorCount++;
        }
      }
      
      console.log(`🎉 Transcript fix completed: ${successCount} successful, ${errorCount} failed`);
      
      toast({
        title: "Transcript Fix Completed",
        description: `Successfully fixed ${successCount} transcripts. ${errorCount} failed.`,
        variant: successCount > 0 ? "default" : "destructive"
      });
      
      // Refresh the transcript list
      await fetchTranscripts();
      
    } catch (error) {
      console.error('❌ Error in transcript fix process:', error);
      toast({
        title: "Error",
        description: "Failed to fix transcripts",
        variant: "destructive"
      });
    } finally {
      setFixingTranscripts(false);
    }
  };

  const filteredAndSortedTranscripts = useMemo(() => {
    let filtered = transcripts.filter(transcript => {
      const matchesSearch = searchTerm === '' || 
        transcript.video_title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        transcript.channel_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        transcript.user_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        transcript.transcript.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesSource = sourceFilter === 'all' || transcript.source === sourceFilter;
      const matchesConfidence = transcript.confidence >= confidenceRange[0] && transcript.confidence <= confidenceRange[1];

      return matchesSearch && matchesSource && matchesConfidence;
    });

    // Sort
    filtered.sort((a, b) => {
      let aValue: any, bValue: any;
      
      switch (sortBy) {
        case 'date':
          aValue = new Date(a.created_at);
          bValue = new Date(b.created_at);
          break;
        case 'user':
          aValue = a.user_email || '';
          bValue = b.user_email || '';
          break;
        case 'channel':
          aValue = a.channel_name || '';
          bValue = b.channel_name || '';
          break;
        case 'confidence':
          aValue = a.confidence;
          bValue = b.confidence;
          break;
        default:
          aValue = new Date(a.created_at);
          bValue = new Date(b.created_at);
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    return filtered;
  }, [transcripts, searchTerm, sourceFilter, confidenceRange, sortBy, sortOrder]);

  const handleBulkRegenerate = async () => {
    if (selectedTranscripts.length === 0) {
      toast({
        title: "No Selection",
        description: "Please select transcripts to regenerate",
        variant: "destructive"
      });
      return;
    }

    try {
      for (const videoId of selectedTranscripts) {
        await supabase.functions.invoke('enhanced-transcript-extractor', {
          body: { video_id: videoId, user_id: user?.id, force_refresh: true }
        });
      }

      toast({
        title: "Success",
        description: `Regenerated ${selectedTranscripts.length} transcripts`
      });

      setSelectedTranscripts([]);
      fetchTranscripts();
    } catch (error) {
      console.error('Error regenerating transcripts:', error);
      toast({
        title: "Error",
        description: "Failed to regenerate transcripts",
        variant: "destructive"
      });
    }
  };

  const handleBulkDelete = async () => {
    if (selectedTranscripts.length === 0) {
      toast({
        title: "No Selection",
        description: "Please select transcripts to delete",
        variant: "destructive"
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('youtube_transcript_master')
        .delete()
        .in('video_id', selectedTranscripts);

      if (error) throw error;

      toast({
        title: "Success",
        description: `Deleted ${selectedTranscripts.length} transcripts`
      });

      setSelectedTranscripts([]);
      fetchTranscripts();
      fetchAnalytics();
    } catch (error) {
      console.error('Error deleting transcripts:', error);
      toast({
        title: "Error",
        description: "Failed to delete transcripts",
        variant: "destructive"
      });
    }
  };

  const exportToCSV = () => {
    const headers = ['Video ID', 'Video Title', 'Channel', 'User', 'Source', 'Language', 'Confidence', 'Created', 'Transcript'];
    const csvContent = [
      headers.join(','),
      ...filteredAndSortedTranscripts.map(t => [
        t.video_id,
        `"${t.video_title || ''}"`,
        `"${t.channel_name || ''}"`,
        `"${t.user_email || ''}"`,
        t.source,
        t.language,
        t.confidence,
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

  const toggleTranscriptExpansion = (videoId: string) => {
    setExpandedTranscript(expandedTranscript === videoId ? null : videoId);
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return 'bg-green-100 text-green-800';
    if (confidence >= 60) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  const getSourceIcon = (source: string) => {
    switch (source) {
      case 'youtube_api': return '🎥';
      case 'ai_generated': return '🤖';
      case 'description': return '📝';
      default: return '📄';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Transcript Center</h1>
            <p className="text-gray-300">Manage and analyze video transcripts</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setViewMode(viewMode === 'list' ? 'grid' : 'list')}
            >
              {viewMode === 'list' ? <Grid className="h-4 w-4" /> : <List className="h-4 w-4" />}
              {viewMode === 'list' ? 'Grid' : 'List'} View
            </Button>
            <Button variant="outline" size="sm" onClick={exportToCSV}>
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={fixTranscripts}
              disabled={fixingTranscripts}
              className="border-orange-500 text-orange-500 hover:bg-orange-500 hover:text-white"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${fixingTranscripts ? 'animate-spin' : ''}`} />
              {fixingTranscripts ? 'Fixing...' : 'Fix Transcripts'}
            </Button>
          </div>
        </div>

        {/* Analytics Panel */}
        {analytics && (
          <Card className="bg-white/10 border-white/20">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Analytics Overview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-white">{analytics.totalTranscripts}</div>
                  <div className="text-sm text-gray-300">Total Transcripts</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-white">{analytics.successRate}%</div>
                  <div className="text-sm text-gray-300">Success Rate</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-white">{analytics.avgConfidence.toFixed(1)}%</div>
                  <div className="text-sm text-gray-300">Avg Confidence</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-white">{analytics.avgProcessingTime}s</div>
                  <div className="text-sm text-gray-300">Avg Processing</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-white">{analytics.storageUsage.toFixed(1)}MB</div>
                  <div className="text-sm text-gray-300">Storage Usage</div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Filters and Controls */}
        <Card className="bg-white/10 border-white/20">
          <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search transcripts..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-white/10 border-white/20 text-white placeholder-gray-400"
                />
              </div>
              
              <Select value={sourceFilter} onValueChange={setSourceFilter}>
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue placeholder="Filter by source" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sources</SelectItem>
                  <SelectItem value="youtube_api">YouTube API</SelectItem>
                  <SelectItem value="ai_generated">AI Generated</SelectItem>
                  <SelectItem value="description">Description</SelectItem>
                </SelectContent>
              </Select>

              <div className="space-y-2">
                <label className="text-sm text-gray-300">Confidence Range</label>
                <Slider
                  value={confidenceRange}
                  onValueChange={setConfidenceRange}
                  max={100}
                  min={0}
                  step={5}
                  className="w-full"
                />
                <div className="text-xs text-gray-400">
                  {confidenceRange[0]}% - {confidenceRange[1]}%
                </div>
              </div>

              <div className="flex gap-2">
                <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
                  <SelectTrigger className="bg-white/10 border-white/20 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="date">Date</SelectItem>
                    <SelectItem value="user">User</SelectItem>
                    <SelectItem value="channel">Channel</SelectItem>
                    <SelectItem value="confidence">Confidence</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                >
                  {sortOrder === 'asc' ? '↑' : '↓'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Bulk Actions */}
        {selectedTranscripts.length > 0 && (
          <Card className="bg-blue-500/20 border-blue-500/30">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-white">
                  {selectedTranscripts.length} transcript(s) selected
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleBulkRegenerate}
                    className="border-green-500 text-green-500 hover:bg-green-500 hover:text-white"
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Regenerate
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleBulkDelete}
                    className="border-red-500 text-red-500 hover:bg-red-500 hover:text-white"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Transcripts List/Grid */}
        {loading ? (
          <Card className="bg-white/10 border-white/20">
            <CardContent className="p-8 text-center">
              <div className="text-white">Loading transcripts...</div>
            </CardContent>
          </Card>
        ) : filteredAndSortedTranscripts.length === 0 ? (
          <Card className="bg-white/10 border-white/20">
            <CardContent className="p-8 text-center">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <div className="text-white text-lg mb-2">No transcripts found</div>
              <div className="text-gray-400">Try adjusting your filters or search terms</div>
            </CardContent>
          </Card>
        ) : viewMode === 'list' ? (
          <Card className="bg-white/10 border-white/20">
            <Table>
              <TableHeader>
                <TableRow className="border-white/20">
                  <TableHead className="text-black font-semibold">
                    <input
                      type="checkbox"
                      checked={selectedTranscripts.length === filteredAndSortedTranscripts.length}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedTranscripts(filteredAndSortedTranscripts.map(t => t.video_id));
                        } else {
                          setSelectedTranscripts([]);
                        }
                      }}
                    />
                  </TableHead>
                  <TableHead className="text-black font-semibold">Video</TableHead>
                  <TableHead className="text-black font-semibold">Channel</TableHead>
                  <TableHead className="text-black font-semibold">User</TableHead>
                  <TableHead className="text-black font-semibold">Source</TableHead>
                  <TableHead className="text-black font-semibold">Confidence</TableHead>
                  <TableHead className="text-black font-semibold">Date</TableHead>
                  <TableHead className="text-black font-semibold">Transcript Preview</TableHead>
                  <TableHead className="text-black font-semibold">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAndSortedTranscripts.map((transcript) => (
                  <TableRow key={transcript.id} className="border-white/20">
                    <TableCell>
                      <input
                        type="checkbox"
                        checked={selectedTranscripts.includes(transcript.video_id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedTranscripts([...selectedTranscripts, transcript.video_id]);
                          } else {
                            setSelectedTranscripts(selectedTranscripts.filter(id => id !== transcript.video_id));
                          }
                        }}
                      />
                    </TableCell>
                    <TableCell className="text-white">
                      <div>
                        <div className="font-medium">{transcript.video_title || 'Unknown'}</div>
                        <div className="text-sm text-gray-400">{transcript.video_id}</div>
                        <div className="text-xs text-gray-300 mt-1 line-clamp-2">
                          {transcript.transcript.length > 100 
                            ? transcript.transcript.substring(0, 100) + '...' 
                            : transcript.transcript}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-white">{transcript.channel_name || 'Unknown'}</TableCell>
                    <TableCell className="text-white">{transcript.user_email || 'Unknown'}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="bg-white/10 border-white/20 text-white">
                        {getSourceIcon(transcript.source)} {transcript.source}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={getConfidenceColor(transcript.confidence)}>
                        {transcript.confidence}%
                      </Badge>
                    </TableCell>
                    <TableCell className="text-white">
                      {new Date(transcript.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-white">
                      <div className="text-xs line-clamp-2 max-w-xs">
                        {transcript.transcript.length > 80 
                          ? transcript.transcript.substring(0, 80) + '...' 
                          : transcript.transcript}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="outline" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto" aria-describedby="transcript-details">
                            <DialogHeader>
                              <DialogTitle>Transcript Details</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4" id="transcript-details">
                              <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                  <strong>Video:</strong> {transcript.video_title || 'Unknown'}
                                </div>
                                <div>
                                  <strong>Channel:</strong> {transcript.channel_name || 'Unknown'}
                                </div>
                                <div>
                                  <strong>Source:</strong> {transcript.source}
                                </div>
                                <div>
                                  <strong>Confidence:</strong> {transcript.confidence}%
                                </div>
                              </div>
                              <div className="border rounded p-4 bg-gray-50">
                                <div className="text-sm text-gray-600 whitespace-pre-wrap">
                                  {transcript.transcript}
                                </div>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="sm">⋯</Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                            <DropdownMenuItem onClick={() => {
                              // Regenerate single transcript
                              supabase.functions.invoke('enhanced-transcript-extractor', {
                                body: { video_id: transcript.video_id, user_id: user?.id, force_refresh: true }
                              }).then(() => {
                                toast({ title: "Success", description: "Transcript regenerated" });
                                fetchTranscripts();
                              });
                            }}>
                              <RefreshCw className="h-4 w-4 mr-2" />
                              Regenerate
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => {
                              // Delete single transcript
                              supabase.from('youtube_transcript_master')
                                .delete()
                                .eq('video_id', transcript.video_id)
                                .then(() => {
                                  toast({ title: "Success", description: "Transcript deleted" });
                                  fetchTranscripts();
                                  fetchAnalytics();
                                });
                            }}>
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        ) : (
          // Grid View
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAndSortedTranscripts.map((transcript) => (
              <Card key={transcript.id} className="bg-white/10 border-white/20">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-white text-sm line-clamp-2">
                        {transcript.video_title || 'Unknown Video'}
                      </CardTitle>
                      <div className="text-xs text-gray-400 mt-1">
                        {transcript.channel_name || 'Unknown Channel'}
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={selectedTranscripts.includes(transcript.video_id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedTranscripts([...selectedTranscripts, transcript.video_id]);
                        } else {
                          setSelectedTranscripts(selectedTranscripts.filter(id => id !== transcript.video_id));
                        }
                      }}
                    />
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-400">{transcript.user_email || 'Unknown'}</span>
                      <Badge className={getConfidenceColor(transcript.confidence)}>
                        {transcript.confidence}%
                      </Badge>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="bg-white/10 border-white/20 text-white text-xs">
                        {getSourceIcon(transcript.source)} {transcript.source}
                      </Badge>
                      <span className="text-xs text-gray-400">
                        {new Date(transcript.created_at).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="text-xs text-gray-300 line-clamp-3">
                      {transcript.transcript.substring(0, 150)}...
                    </div>

                    <div className="flex gap-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm" className="flex-1">
                            <Eye className="h-3 w-3 mr-1" />
                            View
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                          <DialogHeader>
                            <DialogTitle>Transcript Details</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>
                                <strong>Video:</strong> {transcript.video_title || 'Unknown'}
                              </div>
                              <div>
                                <strong>Channel:</strong> {transcript.channel_name || 'Unknown'}
                              </div>
                              <div>
                                <strong>Source:</strong> {transcript.source}
                              </div>
                              <div>
                                <strong>Confidence:</strong> {transcript.confidence}%
                              </div>
                            </div>
                            <div className="border rounded p-4 bg-gray-50">
                              <div className="text-sm text-gray-600 whitespace-pre-wrap">
                                {transcript.transcript}
                              </div>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm">⋯</Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem onClick={() => {
                            supabase.functions.invoke('enhanced-transcript-extractor', {
                              body: { video_id: transcript.video_id, user_id: user?.id, force_refresh: true }
                            }).then(() => {
                              toast({ title: "Success", description: "Transcript regenerated" });
                              fetchTranscripts();
                            });
                          }}>
                            <RefreshCw className="h-4 w-4 mr-2" />
                            Regenerate
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => {
                            supabase.from('youtube_transcript_master')
                              .delete()
                              .eq('video_id', transcript.video_id)
                              .then(() => {
                                toast({ title: "Success", description: "Transcript deleted" });
                                fetchTranscripts();
                                fetchAnalytics();
                              });
                          }}>
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Debug Panel */}
        <Card className="bg-yellow-500/20 border-yellow-500/30">
          <CardHeader>
            <CardTitle className="text-white">Debug Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="text-white">
                <strong>Total Transcripts in State:</strong> {transcripts.length}
              </div>
              <div className="text-white">
                <strong>Filtered Transcripts:</strong> {filteredAndSortedTranscripts.length}
              </div>
              <div className="text-white">
                <strong>Loading State:</strong> {loading ? 'Loading...' : 'Loaded'}
              </div>
              <div className="text-white">
                <strong>Search Term:</strong> "{searchTerm}"
              </div>
              <div className="text-white">
                <strong>Source Filter:</strong> {sourceFilter}
              </div>
              <div className="text-white">
                <strong>Confidence Range:</strong> {confidenceRange[0]}% - {confidenceRange[1]}%
              </div>
              {transcripts.length > 0 && (
                <div className="text-white">
                  <strong>Sample Transcript:</strong>
                  <pre className="text-xs bg-black/20 p-2 mt-1 rounded overflow-auto max-h-20">
                    {JSON.stringify(transcripts[0], null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Results Summary */}
        <div className="text-center text-gray-400 text-sm">
          Showing {filteredAndSortedTranscripts.length} of {transcripts.length} transcripts
        </div>
      </div>
    </div>
  );
};

export default TranscriptCenter;
