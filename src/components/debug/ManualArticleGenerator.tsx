import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { 
  FileText, 
  Play, 
  Clock, 
  User, 
  Settings, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  Loader2,
  Copy,
  Download,
  Upload
} from 'lucide-react';

interface ManualArticleData {
  video_id: string;
  video_title: string;
  channel_name: string;
  video_duration: string;
  summary: string;
  strategic_fit: string;
  strategic_value: string;
  suggested_title: string;
  customer_id: string;
  user_id: string;
}

interface ArticlePreview {
  id: string;
  video_id: string;
  video_title: string;
  channel_name: string;
  video_duration: string;
  summary: string;
  strategic_fit: string;
  strategic_value: string;
  suggested_title: string;
  status: string;
  created_at: string;
  customer_id: string;
  user_id: string;
}

export const ManualArticleGenerator: React.FC = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [previews, setPreviews] = useState<ArticlePreview[]>([]);
  const [selectedPreview, setSelectedPreview] = useState<ArticlePreview | null>(null);
  const [generatedArticle, setGeneratedArticle] = useState<any>(null);
  const [manualData, setManualData] = useState<ManualArticleData>({
    video_id: '',
    video_title: '',
    channel_name: '',
    video_duration: '',
    summary: '',
    strategic_fit: '',
    strategic_value: '',
    suggested_title: '',
    customer_id: user?.customer_id || '',
    user_id: user?.id || ''
  });

  // Fetch available previews
  const fetchPreviews = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('article_previews')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setPreviews(data || []);
      toast({
        title: "Previews Loaded",
        description: `Found ${data?.length || 0} previews`
      });
    } catch (error) {
      console.error('Error fetching previews:', error);
      toast({
        title: "Error",
        description: "Failed to fetch previews",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Generate article manually
  const generateArticle = async (previewId?: string) => {
    setIsLoading(true);
    try {
      const dataToUse = selectedPreview || manualData;
      
      // Simulate article generation process
      const articleData = {
        title: dataToUse.suggested_title,
        content: `# ${dataToUse.suggested_title}\n\n## Summary\n${dataToUse.summary}\n\n## Strategic Fit\n${dataToUse.strategic_fit}\n\n## Strategic Value\n${dataToUse.strategic_value}\n\n## Video Details\n- **Channel:** ${dataToUse.channel_name}\n- **Duration:** ${dataToUse.video_duration}\n- **Video ID:** ${dataToUse.video_id}\n\n*This article was generated manually for testing purposes.*`,
        excerpt: dataToUse.summary.substring(0, 150) + '...',
        status: 'draft',
        workflow_stage: 'awaiting_final_approval',
        customer_id: dataToUse.customer_id,
        user_id: dataToUse.user_id,
        preview_id: previewId,
        created_at: new Date().toISOString(),
        full_article_generated_at: new Date().toISOString()
      };

      // Insert into articles table
      const { data, error } = await supabase
        .from('articles')
        .insert([articleData])
        .select()
        .single();

      if (error) throw error;

      setGeneratedArticle(data);
      toast({
        title: "Article Generated",
        description: "Article created successfully in database"
      });

      // Update preview status if it exists
      if (previewId) {
        await supabase
          .from('article_previews')
          .update({ 
            status: 'approved',
            generation_article_id: data.id,
            moved_to_generation_at: new Date().toISOString()
          })
          .eq('id', previewId);
      }

    } catch (error) {
      console.error('Error generating article:', error);
      toast({
        title: "Error",
        description: "Failed to generate article",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Copy preview ID
  const copyPreviewId = async (previewId: string) => {
    try {
      await navigator.clipboard.writeText(previewId);
      toast({
        title: "Copied",
        description: "Preview ID copied to clipboard"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to copy Preview ID",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Manual Article Generator
          </CardTitle>
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Use this tool when Edge Functions are down. You can generate articles manually using existing previews or manual data entry.
            </AlertDescription>
          </Alert>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="previews" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="previews">Existing Previews</TabsTrigger>
              <TabsTrigger value="manual">Manual Entry</TabsTrigger>
            </TabsList>

            <TabsContent value="previews" className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Available Previews</h3>
                <Button onClick={fetchPreviews} disabled={isLoading}>
                  {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                  {isLoading ? 'Loading...' : 'Load Previews'}
                </Button>
              </div>

              {previews.length > 0 && (
                <div className="space-y-4">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Preview ID</TableHead>
                        <TableHead>Title</TableHead>
                        <TableHead>Channel</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {previews.map((preview) => (
                        <TableRow key={preview.id}>
                          <TableCell className="font-mono text-xs">
                            {preview.id.substring(0, 8)}...
                          </TableCell>
                          <TableCell className="max-w-xs truncate">
                            {preview.video_title}
                          </TableCell>
                          <TableCell>{preview.channel_name}</TableCell>
                          <TableCell>
                            <Badge variant={preview.status === 'pending' ? 'default' : 'secondary'}>
                              {preview.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs">
                            {new Date(preview.created_at).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                onClick={() => copyPreviewId(preview.id)}
                                variant="outline"
                              >
                                <Copy className="h-3 w-3" />
                              </Button>
                              <Button
                                size="sm"
                                onClick={() => setSelectedPreview(preview)}
                                variant="outline"
                              >
                                <FileText className="h-3 w-3" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>

                  {selectedPreview && (
                    <Card className="border-blue-200 bg-blue-50">
                      <CardHeader>
                        <CardTitle className="text-blue-800">Selected Preview</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label>Video Title</Label>
                            <p className="text-sm">{selectedPreview.video_title}</p>
                          </div>
                          <div>
                            <Label>Channel</Label>
                            <p className="text-sm">{selectedPreview.channel_name}</p>
                          </div>
                          <div>
                            <Label>Duration</Label>
                            <p className="text-sm">{selectedPreview.video_duration}</p>
                          </div>
                          <div>
                            <Label>Status</Label>
                            <Badge variant={selectedPreview.status === 'pending' ? 'default' : 'secondary'}>
                              {selectedPreview.status}
                            </Badge>
                          </div>
                        </div>
                        <div>
                          <Label>Summary</Label>
                          <p className="text-sm">{selectedPreview.summary}</p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            onClick={() => generateArticle(selectedPreview.id)}
                            disabled={isLoading}
                            className="bg-blue-600 hover:bg-blue-700"
                          >
                            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                            {isLoading ? 'Generating...' : 'Generate Article'}
                          </Button>
                          <Button
                            onClick={() => setSelectedPreview(null)}
                            variant="outline"
                          >
                            <XCircle className="h-4 w-4" />
                            Clear Selection
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent value="manual" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Manual Data Entry</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="video_id">Video ID</Label>
                      <Input
                        id="video_id"
                        value={manualData.video_id}
                        onChange={(e) => setManualData(prev => ({ ...prev, video_id: e.target.value }))}
                        placeholder="YouTube video ID"
                      />
                    </div>
                    <div>
                      <Label htmlFor="video_title">Video Title</Label>
                      <Input
                        id="video_title"
                        value={manualData.video_title}
                        onChange={(e) => setManualData(prev => ({ ...prev, video_title: e.target.value }))}
                        placeholder="Video title"
                      />
                    </div>
                    <div>
                      <Label htmlFor="channel_name">Channel Name</Label>
                      <Input
                        id="channel_name"
                        value={manualData.channel_name}
                        onChange={(e) => setManualData(prev => ({ ...prev, channel_name: e.target.value }))}
                        placeholder="Channel name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="video_duration">Duration</Label>
                      <Input
                        id="video_duration"
                        value={manualData.video_duration}
                        onChange={(e) => setManualData(prev => ({ ...prev, video_duration: e.target.value }))}
                        placeholder="PT10M30S"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="suggested_title">Suggested Title</Label>
                    <Input
                      id="suggested_title"
                      value={manualData.suggested_title}
                      onChange={(e) => setManualData(prev => ({ ...prev, suggested_title: e.target.value }))}
                      placeholder="Article title"
                    />
                  </div>

                  <div>
                    <Label htmlFor="summary">Summary</Label>
                    <Textarea
                      id="summary"
                      value={manualData.summary}
                      onChange={(e) => setManualData(prev => ({ ...prev, summary: e.target.value }))}
                      placeholder="Article summary"
                      rows={3}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="strategic_fit">Strategic Fit</Label>
                      <Textarea
                        id="strategic_fit"
                        value={manualData.strategic_fit}
                        onChange={(e) => setManualData(prev => ({ ...prev, strategic_fit: e.target.value }))}
                        placeholder="Strategic fit analysis"
                        rows={3}
                      />
                    </div>
                    <div>
                      <Label htmlFor="strategic_value">Strategic Value</Label>
                      <Textarea
                        id="strategic_value"
                        value={manualData.strategic_value}
                        onChange={(e) => setManualData(prev => ({ ...prev, strategic_value: e.target.value }))}
                        placeholder="Strategic value analysis"
                        rows={3}
                      />
                    </div>
                  </div>

                  <Button
                    onClick={() => generateArticle()}
                    disabled={isLoading || !manualData.suggested_title}
                    className="w-full"
                  >
                    {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                    {isLoading ? 'Generating Article...' : 'Generate Article from Manual Data'}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {generatedArticle && (
            <Card className="border-green-200 bg-green-50 mt-6">
              <CardHeader>
                <CardTitle className="text-green-800 flex items-center gap-2">
                  <CheckCircle className="h-5 w-5" />
                  Article Generated Successfully
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Article ID</Label>
                    <p className="text-sm font-mono">{generatedArticle.id}</p>
                  </div>
                  <div>
                    <Label>Status</Label>
                    <Badge variant="default">{generatedArticle.status}</Badge>
                  </div>
                  <div>
                    <Label>Workflow Stage</Label>
                    <Badge variant="secondary">{generatedArticle.workflow_stage}</Badge>
                  </div>
                  <div>
                    <Label>Created At</Label>
                    <p className="text-sm">{new Date(generatedArticle.created_at).toLocaleString()}</p>
                  </div>
                </div>
                <div>
                  <Label>Title</Label>
                  <p className="text-sm font-medium">{generatedArticle.title}</p>
                </div>
                <div>
                  <Label>Excerpt</Label>
                  <p className="text-sm">{generatedArticle.excerpt}</p>
                </div>
                <Button
                  onClick={() => setGeneratedArticle(null)}
                  variant="outline"
                >
                  <XCircle className="h-4 w-4" />
                  Clear Result
                </Button>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
    </div>
  );
}; 