
import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Eye, Zap, Clock, CheckCircle } from 'lucide-react';
import { ArticlePreviewTable } from './ArticlePreviewTable';
import { ArticlePreview, ArticlePreviewService } from '@/services/ArticlePreviewService';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface ArticlePreviewManagerProps {
  customerId: string;
}

const ArticlePreviewManager = ({ customerId }: ArticlePreviewManagerProps) => {
  const [previews, setPreviews] = useState<ArticlePreview[]>([]);
  const [loading, setLoading] = useState(true);
  const [generatingPreviews, setGeneratingPreviews] = useState(false);
  const [activeTab, setActiveTab] = useState('pending');

  useEffect(() => {
    loadPreviews();
  }, [customerId]);

  const loadPreviews = async () => {
    try {
      const data = await ArticlePreviewService.getPreviewsForCustomer(customerId);
      setPreviews(data);
    } catch (error) {
      console.error('Error loading previews:', error);
      toast({
        title: "Error",
        description: "Failed to load article previews",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const generatePreviewsFromVideos = async () => {
    setGeneratingPreviews(true);
    try {
      // Get customer data and strategy settings
      const { data: customer } = await supabase
        .from('customers')
        .select('*')
        .eq('id', customerId)
        .single();

      if (!customer) throw new Error('Customer not found');

      // Get recent YouTube channels for this customer
      const { data: channels } = await supabase
        .from('youtube_channels')
        .select('*')
        .eq('customer_id', customerId)
        .eq('active_status', true);

      if (!channels || channels.length === 0) {
        toast({
          title: "No Channels",
          description: "No active YouTube channels found. Please add some channels first.",
          variant: "destructive"
        });
        return;
      }

      // For demo purposes, let's generate previews for a mock video set
      // In production, this would trigger the YouTube monitoring with preview mode
      const { data, error } = await supabase.functions.invoke('youtube-monitor', {
        body: {
          customerId: customerId,
          customerEmail: customer.email,
          previewMode: true, // New flag to only generate previews
          manual: true
        }
      });

      if (error) throw error;

      toast({
        title: "Previews Generated",
        description: `Generated ${data?.previewsCreated || 0} article previews for review`,
      });

      loadPreviews();
    } catch (error) {
      console.error('Error generating previews:', error);
      toast({
        title: "Error",
        description: "Failed to generate article previews",
        variant: "destructive"
      });
    } finally {
      setGeneratingPreviews(false);
    }
  };

  const handleGenerateFullArticle = async (preview: ArticlePreview) => {
    try {
      // Trigger full article generation for approved preview
      const { data, error } = await supabase.functions.invoke('youtube-monitor', {
        body: {
          customerId: customerId,
          generateFromPreview: preview.id,
          previewData: preview
        }
      });

      if (error) throw error;

      toast({
        title: "Article Generation Started",
        description: "Full article generation has been started for the approved preview.",
      });

      // Update the preview with article_id if returned
      if (data?.articleId) {
        await supabase
          .from('article_previews')
          .update({ article_id: data.articleId })
          .eq('id', preview.id);
      }

      loadPreviews();
    } catch (error) {
      console.error('Error generating full article:', error);
      toast({
        title: "Error",
        description: "Failed to generate full article",
        variant: "destructive"
      });
    }
  };

  const pendingPreviews = previews.filter(p => p.status === 'pending');
  const approvedPreviews = previews.filter(p => p.status === 'approved');
  const rejectedPreviews = previews.filter(p => p.status === 'rejected');

  if (loading) {
    return <div className="text-center text-gray-400">Loading previews...</div>;
  }

  return (
    <div className="space-y-6">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-white flex items-center gap-2">
                <Eye className="w-5 h-5 text-blue-400" />
                Article Preview & Approval Layer
              </CardTitle>
              <CardDescription className="text-gray-300">
                Review strategic summaries before generating full articles to save tokens and improve quality
              </CardDescription>
            </div>
            <Button
              onClick={generatePreviewsFromVideos}
              disabled={generatingPreviews}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {generatingPreviews ? (
                <>
                  <Clock className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 mr-2" />
                  Generate Previews
                </>
              )}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-yellow-400 text-sm font-medium">Pending Review</p>
                  <p className="text-white text-2xl font-bold">{pendingPreviews.length}</p>
                </div>
                <Clock className="w-8 h-8 text-yellow-400" />
              </div>
            </div>
            <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-400 text-sm font-medium">Approved</p>
                  <p className="text-white text-2xl font-bold">{approvedPreviews.length}</p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-400" />
              </div>
            </div>
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-red-400 text-sm font-medium">Rejected</p>
                  <p className="text-white text-2xl font-bold">{rejectedPreviews.length}</p>
                </div>
                <Badge variant="outline" className="text-red-400 border-red-400">
                  Saved Tokens
                </Badge>
              </div>
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3 bg-white/10">
              <TabsTrigger value="pending" className="text-white">
                Pending ({pendingPreviews.length})
              </TabsTrigger>
              <TabsTrigger value="approved" className="text-white">
                Approved ({approvedPreviews.length})
              </TabsTrigger>
              <TabsTrigger value="rejected" className="text-white">
                Rejected ({rejectedPreviews.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="pending" className="mt-4">
              <ArticlePreviewTable
                previews={pendingPreviews}
                onPreviewUpdate={loadPreviews}
                onGenerateFullArticle={handleGenerateFullArticle}
              />
            </TabsContent>

            <TabsContent value="approved" className="mt-4">
              <ArticlePreviewTable
                previews={approvedPreviews}
                onPreviewUpdate={loadPreviews}
                onGenerateFullArticle={handleGenerateFullArticle}
              />
            </TabsContent>

            <TabsContent value="rejected" className="mt-4">
              <ArticlePreviewTable
                previews={rejectedPreviews}
                onPreviewUpdate={loadPreviews}
                onGenerateFullArticle={handleGenerateFullArticle}
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default ArticlePreviewManager;
