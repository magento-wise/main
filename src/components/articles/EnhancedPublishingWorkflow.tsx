import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { 
  Sparkles, 
  CheckCircle, 
  AlertTriangle, 
  Clock, 
  Eye, 
  Download,
  Rocket,
  Image as ImageIcon,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import { useArticleBannerGeneration } from '@/hooks/useArticleBannerGeneration';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

interface Article {
  id: string;
  title: string;
  content: string;
  excerpt: string;
  status: string;
  channel_name?: string;
  video_id?: string;
  customer_id: string;
  created_at: string;
  published_at?: string;
  wordpress_post_id?: number;
  featured_image_url?: string;
}

interface BannerInfo {
  id: string;
  banner_url: string;
  generation_status: string;
  created_at: string;
  banner_prompt?: string;
  ai_service_used?: string;
}

interface PublishingItem {
  id: string;
  article_id: string;
  status: string;
  scheduled_date: string;
  created_at: string;
  updated_at?: string;
  error_message?: string;
  priority?: number;
  publish_method: string;
  wordpress_settings?: any;
  article?: Article;
  banner?: BannerInfo;
}

interface EnhancedPublishingWorkflowProps {
  customerId: string;
  onRefresh?: () => void;
}

const EnhancedPublishingWorkflow: React.FC<EnhancedPublishingWorkflowProps> = ({ 
  customerId, 
  onRefresh 
}) => {
  const { user } = useAuth();
  const [publishingItems, setPublishingItems] = useState<PublishingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<PublishingItem | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [processingItems, setProcessingItems] = useState<Set<string>>(new Set());

  const { generateBannerForArticle, generatingArticles } = useArticleBannerGeneration({
    onSuccess: (articleId, bannerUrl) => {
      console.log('Banner generated for article:', articleId);
      toast({
        title: "Banner Generated",
        description: "Article banner has been created successfully",
      });
      loadPublishingItems();
    }
  });

  const loadPublishingItems = async () => {
    try {
      const { data, error } = await supabase
        .from('publishing_queue')
        .select(`
          *,
          articles(
            id,
            title,
            content,
            excerpt,
            status,
            channel_name,
            video_id,
            customer_id,
            created_at,
            published_at,
            wordpress_post_id,
            featured_image_url
          )
        `)
        .eq('customer_id', customerId)
        .in('status', ['pending', 'processing', 'banner_generating'])
        .order('priority', { ascending: true })
        .order('created_at', { ascending: true });

      if (error) throw error;

      // Load banner information for each article
      const itemsWithBanners = await Promise.all(
        (data || []).map(async (item) => {
          if (item.articles) {
            const { data: bannerData } = await supabase
              .from('article_banners')
              .select('*')
              .eq('article_id', item.article_id)
              .eq('generation_status', 'completed')
              .order('created_at', { ascending: false })
              .limit(1)
              .maybeSingle();

            return {
              ...item,
              article: item.articles,
              banner: bannerData
            };
          }
          return item;
        })
      );

      setPublishingItems(itemsWithBanners);
    } catch (error) {
      console.error('Error loading publishing items:', error);
      toast({
        title: "Error",
        description: "Failed to load publishing queue",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleBannerGeneration = async (item: PublishingItem) => {
    if (!item.article) return;

    try {
      // Update status to indicate banner is being generated
      await supabase
        .from('publishing_queue')
        .update({ status: 'banner_generating' })
        .eq('id', item.id);

      // Generate banner
      await generateBannerForArticle(item.article.id, item.article.title);

      // Update status back to pending after banner generation
      await supabase
        .from('publishing_queue')
        .update({ status: 'pending' })
        .eq('id', item.id);

      loadPublishingItems();
    } catch (error) {
      console.error('Error generating banner:', error);
      toast({
        title: "Banner Generation Failed",
        description: "Failed to generate banner. Publishing can continue without banner.",
        variant: "destructive"
      });
    }
  };

  const handlePublishToWordPress = async (item: PublishingItem) => {
    if (!item.article) return;

    setProcessingItems(prev => new Set(prev).add(item.id));

    try {
      // Update status to processing
      await supabase
        .from('publishing_queue')
        .update({ status: 'processing' })
        .eq('id', item.id);

      // Get WordPress credentials
      const { data: wpCredentials, error: wpError } = await supabase
        .from('user_wp_credentials')
        .select('*')
        .eq('user_id', user?.id)
        .eq('status', 'connected')
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (wpError || !wpCredentials) {
        throw new Error('WordPress connection not found. Please connect your WordPress site first.');
      }

      // Prepare post data
      const postData: any = {
        title: item.article.title,
        content: item.article.content || '',
        status: 'publish',
        excerpt: item.article.excerpt
      };

      // Add featured image if banner exists
      if (item.banner?.banner_url) {
        postData.featured_media = item.banner.banner_url;
      }

      // Make WordPress API request
      const cleanUrl = wpCredentials.wp_url.replace(/\/$/, '');
      const credentials = btoa(`${wpCredentials.wp_username}:${wpCredentials.wp_password}`);

      const response = await fetch(`${cleanUrl}/wp-json/wp/v2/posts`, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(postData)
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`WordPress API error: ${response.status} - ${errorData}`);
      }

      const result = await response.json();

      // Update article status
      await supabase
        .from('articles')
        .update({ 
          status: 'published',
          published_at: new Date().toISOString(),
          wordpress_post_id: result.id,
          featured_image_url: item.banner?.banner_url || null
        })
        .eq('id', item.article.id);

      // Mark publishing queue item as completed
      await supabase
        .from('publishing_queue')
        .update({ 
          status: 'completed',
          published_at: new Date().toISOString()
        })
        .eq('id', item.id);

      toast({
        title: "Article Published Successfully! 🚀",
        description: `"${item.article.title}" has been published to WordPress.`,
      });

      loadPublishingItems();
      onRefresh?.();
    } catch (error) {
      console.error('Error publishing article:', error);
      
      // Update status to failed
      await supabase
        .from('publishing_queue')
        .update({ 
          status: 'failed',
          error_message: error instanceof Error ? error.message : 'Unknown error'
        })
        .eq('id', item.id);

      toast({
        title: "Publishing Failed",
        description: error instanceof Error ? error.message : "Failed to publish article",
        variant: "destructive"
      });
    } finally {
      setProcessingItems(prev => {
        const newSet = new Set(prev);
        newSet.delete(item.id);
        return newSet;
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-600';
      case 'processing': return 'bg-blue-600';
      case 'banner_generating': return 'bg-purple-600';
      case 'completed': return 'bg-green-600';
      case 'failed': return 'bg-red-600';
      default: return 'bg-gray-600';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return 'Ready to Publish';
      case 'processing': return 'Publishing...';
      case 'banner_generating': return 'Generating Banner...';
      case 'completed': return 'Published';
      case 'failed': return 'Failed';
      default: return 'Unknown';
    }
  };

  useEffect(() => {
    if (customerId) {
      loadPublishingItems();
    }
  }, [customerId]);

  useEffect(() => {
    if (!customerId) return;

    const channel = supabase
      .channel('publishing-queue-updates')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'publishing_queue' }, 
        () => loadPublishingItems()
      )
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'article_banners' }, 
        () => loadPublishingItems()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [customerId]);

  if (loading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <RefreshCw className="w-6 h-6 animate-spin text-blue-400 mr-2" />
            <span className="text-white">Loading publishing queue...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-white">Publishing Queue</h2>
        <Button 
          onClick={loadPublishingItems}
          size="sm"
          variant="outline"
          className="text-white border-white/20"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {publishingItems.length === 0 ? (
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-6 text-center">
            <Rocket className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-400">No articles in publishing queue</p>
            <p className="text-sm text-gray-500 mt-2">
              Articles will appear here when they're ready for publishing
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {publishingItems.map((item) => (
            <Card key={item.id} className="bg-white/5 backdrop-blur-md border-white/10">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-lg font-medium text-white mb-2">
                      {item.article?.title || 'Unknown Article'}
                    </h3>
                    <div className="flex items-center gap-4 text-sm text-gray-400 mb-4">
                      <div className="flex items-center gap-2">
                        <Badge className={`${getStatusColor(item.status)} text-white`}>
                          {getStatusText(item.status)}
                        </Badge>
                      </div>
                      {item.article?.channel_name && (
                        <span>Channel: {item.article.channel_name}</span>
                      )}
                      <span>Scheduled: {new Date(item.scheduled_date).toLocaleString()}</span>
                    </div>
                    
                    {/* Banner Status */}
                    <div className="flex items-center gap-4 mb-4">
                      <div className="flex items-center gap-2">
                        <ImageIcon className="w-4 h-4 text-purple-400" />
                        <span className="text-sm text-gray-300">Banner:</span>
                        {item.banner ? (
                          <Badge className="bg-green-600 text-white">Ready</Badge>
                        ) : (
                          <Badge className="bg-gray-600 text-white">Not Generated</Badge>
                        )}
                      </div>
                      
                      {item.banner && (
                        <div className="flex items-center gap-2">
                          <img 
                            src={item.banner.banner_url} 
                            alt="Banner preview"
                            className="w-8 h-5 rounded object-cover border border-white/20"
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedItem(item);
                              setShowDetailsModal(true);
                            }}
                            className="text-xs text-white border-white/20 hover:bg-white/10"
                          >
                            <Eye className="w-3 h-3 mr-1" />
                            Preview
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex flex-col gap-2">
                    {/* Banner Generation Button */}
                    {!item.banner && (
                      <Button
                        onClick={() => handleBannerGeneration(item)}
                        disabled={generatingArticles.has(item.article?.id || '') || item.status === 'banner_generating'}
                        size="sm"
                        className="bg-purple-600 hover:bg-purple-700 text-white"
                      >
                        {generatingArticles.has(item.article?.id || '') || item.status === 'banner_generating' ? (
                          <>
                            <Sparkles className="w-3 h-3 mr-1 animate-spin" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3 h-3 mr-1" />
                            Generate Banner
                          </>
                        )}
                      </Button>
                    )}
                    
                    {/* Publish Button */}
                    <Button
                      onClick={() => handlePublishToWordPress(item)}
                      disabled={processingItems.has(item.id) || item.status === 'processing'}
                      size="sm"
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      {processingItems.has(item.id) || item.status === 'processing' ? (
                        <>
                          <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
                          Publishing...
                        </>
                      ) : (
                        <>
                          <Rocket className="w-3 h-3 mr-1" />
                          Publish Now
                        </>
                      )}
                    </Button>
                  </div>
                </div>
                
                {/* Error Message */}
                {item.error_message && (
                  <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-400" />
                      <span className="text-sm text-red-300">Error: {item.error_message}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Banner Preview Modal */}
      {selectedItem && selectedItem.banner && (
        <Dialog open={showDetailsModal} onOpenChange={setShowDetailsModal}>
          <DialogContent className="max-w-4xl bg-black/90 border-white/20">
            <DialogHeader>
              <DialogTitle className="text-white">Banner Preview - {selectedItem.article?.title}</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="relative">
                <img 
                  src={selectedItem.banner.banner_url} 
                  alt={`Banner for ${selectedItem.article?.title}`}
                  className="w-full h-auto rounded-lg border border-white/10"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-300 space-y-1">
                  <p><span className="text-white">Generated:</span> {new Date(selectedItem.banner.created_at).toLocaleString()}</p>
                  <p><span className="text-white">Service:</span> {selectedItem.banner.ai_service_used || 'DALL-E'}</p>
                  {selectedItem.banner.banner_prompt && (
                    <p><span className="text-white">Prompt:</span> {selectedItem.banner.banner_prompt.substring(0, 100)}...</p>
                  )}
                </div>
                
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const link = document.createElement('a');
                      link.href = selectedItem.banner!.banner_url;
                      link.download = `banner-${selectedItem.article?.title?.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.png`;
                      link.click();
                    }}
                    className="border-white/20 text-white hover:bg-white/10"
                  >
                    <Download className="w-3 h-3 mr-1" />
                    Download
                  </Button>
                  
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setShowDetailsModal(false);
                      if (selectedItem.article) {
                        handleBannerGeneration(selectedItem);
                      }
                    }}
                    className="border-white/20 text-white hover:bg-white/10"
                  >
                    <Sparkles className="w-3 h-3 mr-1" />
                    Regenerate
                  </Button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default EnhancedPublishingWorkflow;