import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Eye, FileText, Upload, CheckCircle, Clock, ArrowRight, Zap, Trash2, Check } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { Checkbox } from '@/components/ui/checkbox';
import ArticleBannerPreview from '@/components/articles/ArticleBannerPreview';

interface ApprovedPreview {
  id: string;
  suggested_title: string;
  summary: string;
  video_title: string;
  channel_name: string;
  video_id: string;
  video_url: string;
  created_at: string;
  article_id: string | null;
}

interface PendingArticle {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  status: string;
  channel_name: string;
  video_id: string;
  created_at: string;
  published_at?: string | null;
  wordpress_post_id: number | null;
}

const PublishPending = () => {
  const { user, loading } = useAuth();
  const [customerId, setCustomerId] = useState<string>('');
  const [approvedPreviews, setApprovedPreviews] = useState<ApprovedPreview[]>([]);
  const [pendingArticles, setPendingArticles] = useState<PendingArticle[]>([]);
  const [publishedArticles, setPublishedArticles] = useState<PendingArticle[]>([]);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [generatingArticle, setGeneratingArticle] = useState<string | null>(null);
  const [publishingArticle, setPublishingArticle] = useState<string | null>(null);
  
  // Selection states for bulk actions
  const [selectedPreviews, setSelectedPreviews] = useState<Set<string>>(new Set());
  const [selectedPending, setSelectedPending] = useState<Set<string>>(new Set());
  const [selectedPublished, setSelectedPublished] = useState<Set<string>>(new Set());
  
  // Bulk operation states
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [bulkPublishing, setBulkPublishing] = useState(false);

  useEffect(() => {
    const getCustomerId = async () => {
      if (user) {
        const { data, error } = await supabase
          .from('customers')
          .select('id')
          .eq('user_id', user.id)
          .single();
        
        if (data && !error) {
          setCustomerId(data.id);
        }
      }
    };
    
    getCustomerId();
  }, [user]);

  useEffect(() => {
    if (customerId) {
      loadData();
    }
  }, [customerId, refreshTrigger]);

  const loadData = async () => {
    try {
      // Load approved previews without articles
      const { data: previews, error: previewsError } = await supabase
        .from('article_previews')
        .select('*')
        .eq('status', 'approved')
        .is('article_id', null)
        .order('created_at', { ascending: false });

      if (previewsError) throw previewsError;
      setApprovedPreviews(previews || []);

      // Load pending articles (generated from approved previews only)
      const { data: pending, error: pendingError } = await supabase
        .from('articles')
        .select(`
          *,
          article_previews!inner(id, status)
        `)
        .eq('customer_id', customerId)
        .eq('status', 'pending')
        .eq('article_previews.status', 'approved')
        .order('created_at', { ascending: false });

      if (pendingError) throw pendingError;
      setPendingArticles(pending || []);

      // Load published articles (recent)
      const { data: published, error: publishedError } = await supabase
        .from('articles')
        .select('*')
        .eq('customer_id', customerId)
        .eq('status', 'published')
        .order('published_at', { ascending: false })
        .limit(10);

      if (publishedError) throw publishedError;
      setPublishedArticles(published || []);

    } catch (error) {
      console.error('Error loading data:', error);
      toast({
        title: "Error",
        description: "Failed to load publishing pipeline data",
        variant: "destructive"
      });
    }
  };

  const generateFullArticle = async (preview: ApprovedPreview) => {
    setGeneratingArticle(preview.id);
    try {
      console.log('Generating full article for preview:', preview.id);
      
      // Create the prompt for full article generation
      const prompt = `Generate a comprehensive article based on this preview:

TITLE: ${preview.suggested_title}
SUMMARY: ${preview.summary}
VIDEO: ${preview.video_title}
CHANNEL: ${preview.channel_name}

Please create a full, detailed article that expands on this summary. The article should be at least 800 words and include:

TITLE: [SEO-optimized title]
EXCERPT: [2-3 sentence summary]
CONTENT: [Full article content with proper headings and structure]

Make the content valuable, engaging, and actionable for readers.`;

      // Call the generate-articles function
      const { data, error } = await supabase.functions.invoke('generate-articles', {
        body: {
          prompt: prompt,
          maxTokens: 3000,
          temperature: 0.7,
          language: 'English',
          isFullArticle: true,
          userId: user?.id,
          videoData: {
            title: preview.video_title,
            url: preview.video_url,
            channel: preview.channel_name
          }
        }
      });

      if (error) throw error;

      if (data?.success && data?.content) {
        // Parse the generated content
        const content = data.content;
        let title = preview.suggested_title;
        let excerpt = preview.summary;
        let articleContent = content;

        // Try to extract structured content if present
        const titleMatch = content.match(/TITLE:\s*(.+?)(?:\n|EXCERPT:|$)/i);
        const excerptMatch = content.match(/EXCERPT:\s*(.+?)(?:\n|CONTENT:|$)/i);
        const contentMatch = content.match(/CONTENT:\s*([\s\S]+?)$/i);

        if (titleMatch) title = titleMatch[1].trim();
        if (excerptMatch) excerpt = excerptMatch[1].trim();
        if (contentMatch) articleContent = contentMatch[1].trim();

        // Create the full article in the articles table
        const { data: articleData, error: articleError } = await supabase
          .from('articles')
          .insert({
            customer_id: customerId,
            title: title,
            excerpt: excerpt,
            content: articleContent,
            status: 'pending',
            channel_name: preview.channel_name,
            video_id: preview.video_id,
            source_channel_id: null
          })
          .select()
          .single();

        if (articleError) throw articleError;

        // Update the preview with the article_id
        await supabase
          .from('article_previews')
          .update({ article_id: articleData.id })
          .eq('id', preview.id);

        toast({
          title: "Article Generated Successfully",
          description: `Full article "${title}" has been created and is ready for publishing.`,
        });

        setRefreshTrigger(prev => prev + 1);
      } else {
        throw new Error('Failed to generate article content');
      }
      
    } catch (error) {
      console.error('Error generating full article:', error);
      toast({
        title: "Error",
        description: "Failed to generate full article. Please try again.",
        variant: "destructive"
      });
    } finally {
      setGeneratingArticle(null);
    }
  };

  const publishToWordPress = async (article: PendingArticle) => {
    setPublishingArticle(article.id);
    try {
      // Get WordPress credentials from user_wp_credentials table
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Get the most recent active WordPress connection
      const { data: wpCredentials, error: wpError } = await supabase
        .from('user_wp_credentials')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'connected')
        .order('updated_at', { ascending: false })
        .limit(1)
        .single();

      if (wpError || !wpCredentials) {
        throw new Error('WordPress connection not found. Please connect your WordPress site in Settings → Integrations first.');
      }

      // Clean URL and prepare authentication
      const cleanUrl = wpCredentials.wp_url.replace(/\/$/, '');
      const credentials = btoa(`${wpCredentials.wp_username}:${wpCredentials.wp_password}`);

      // Prepare post data
      const postData = {
        title: article.title,
        content: article.content || '',
        status: 'publish',
        excerpt: article.excerpt
      };

      // Make WordPress API request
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

      // Update article with WordPress post ID and published status
      const { error } = await supabase
        .from('articles')
        .update({ 
          status: 'published',
          published_at: new Date().toISOString(),
          wordpress_post_id: result.id
        })
        .eq('id', article.id);

      if (error) throw error;

      toast({
        title: "Article Published Successfully! 🚀",
        description: `"${article.title}" has been published to WordPress. Post ID: ${result.id}`,
      });

      setRefreshTrigger(prev => prev + 1);
      
    } catch (error) {
      console.error('Error publishing article:', error);
      toast({
        title: "Publishing Failed",
        description: error.message || "Failed to publish article. Please check your WordPress connection.",
        variant: "destructive"
      });
    } finally {
      setPublishingArticle(null);
    }
  };

  // Bulk Actions
  const bulkDeletePreviews = async () => {
    if (selectedPreviews.size === 0) return;
    
    setBulkDeleting(true);
    try {
      const { error } = await supabase
        .from('article_previews')
        .delete()
        .in('id', Array.from(selectedPreviews));

      if (error) throw error;

      toast({
        title: "Previews Deleted",
        description: `${selectedPreviews.size} preview(s) deleted successfully.`,
      });

      setSelectedPreviews(new Set());
      setRefreshTrigger(prev => prev + 1);
    } catch (error) {
      console.error('Error deleting previews:', error);
      toast({
        title: "Delete Failed",
        description: "Failed to delete selected previews.",
        variant: "destructive"
      });
    } finally {
      setBulkDeleting(false);
    }
  };

  const bulkDeleteArticles = async (articles: PendingArticle[], setSelection: (set: Set<string>) => void, selection: Set<string>) => {
    if (selection.size === 0) return;
    
    setBulkDeleting(true);
    try {
      const { error } = await supabase
        .from('articles')
        .delete()
        .in('id', Array.from(selection));

      if (error) throw error;

      toast({
        title: "Articles Deleted",
        description: `${selection.size} article(s) deleted successfully.`,
      });

      setSelection(new Set());
      setRefreshTrigger(prev => prev + 1);
    } catch (error) {
      console.error('Error deleting articles:', error);
      toast({
        title: "Delete Failed",
        description: "Failed to delete selected articles.",
        variant: "destructive"
      });
    } finally {
      setBulkDeleting(false);
    }
  };

  const bulkPublishArticles = async () => {
    if (selectedPending.size === 0) return;
    
    setBulkPublishing(true);
    const selectedArticles = pendingArticles.filter(article => selectedPending.has(article.id));
    
    try {
      for (const article of selectedArticles) {
        await publishToWordPress(article);
      }
      
      setSelectedPending(new Set());
    } catch (error) {
      console.error('Error in bulk publish:', error);
    } finally {
      setBulkPublishing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (!user || !customerId) {
    return null;
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AppSidebar />
        
        <div className="flex-1 flex flex-col">
          <header className="h-16 border-b border-white/10 bg-slate-900/50 backdrop-blur-md flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-white hover:bg-white/10" />
              <div>
                <h1 className="text-2xl font-bold text-white">Publishing Pipeline</h1>
                <p className="text-sm text-gray-300">Manage approved article previews through generation, completion, and WordPress publishing</p>
              </div>
            </div>
          </header>

          <main className="flex-1 p-6">
            {/* Statistics Cards */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-400 text-sm font-medium">Ready for Generation</p>
                    <p className="text-white text-2xl font-bold">{approvedPreviews.length}</p>
                  </div>
                  <Zap className="w-8 h-8 text-blue-400" />
                </div>
              </div>
              <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-yellow-400 text-sm font-medium">Ready to Publish</p>
                    <p className="text-white text-2xl font-bold">{pendingArticles.length}</p>
                  </div>
                  <Upload className="w-8 h-8 text-yellow-400" />
                </div>
              </div>
              <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-green-400 text-sm font-medium">Recently Published</p>
                    <p className="text-white text-2xl font-bold">{publishedArticles.length}</p>
                  </div>
                  <CheckCircle className="w-8 h-8 text-green-400" />
                </div>
              </div>
            </div>

            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardContent className="p-6">
                <Tabs defaultValue="generation" className="w-full">
                  <TabsList className="grid w-full grid-cols-3 bg-white/10">
                    <TabsTrigger value="generation" className="text-white data-[state=active]:bg-blue-600">
                      Generation ({approvedPreviews.length})
                    </TabsTrigger>
                    <TabsTrigger value="pending" className="text-white data-[state=active]:bg-yellow-600">
                      Ready to Publish ({pendingArticles.length})
                    </TabsTrigger>
                    <TabsTrigger value="published" className="text-white data-[state=active]:bg-green-600">
                      Published ({publishedArticles.length})
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="generation" className="mt-6">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-white mb-4">Approved Previews Ready for Full Article Generation</h3>
                        {selectedPreviews.size > 0 && (
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-white">{selectedPreviews.size} selected</span>
                            <Button
                              onClick={bulkDeletePreviews}
                              disabled={bulkDeleting}
                              variant="destructive"
                              size="sm"
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              {bulkDeleting ? 'Deleting...' : 'Delete Selected'}
                            </Button>
                          </div>
                        )}
                      </div>
                      {approvedPreviews.length === 0 ? (
                        <div className="text-center py-8">
                          <Eye className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                          <p className="text-gray-400">No approved previews waiting for generation</p>
                        </div>
                      ) : (
                        <div className="grid gap-4">
                          {approvedPreviews.map((preview) => (
                            <Card key={preview.id} className="bg-white/5 border-white/10">
                              <CardContent className="p-4">
                                <div className="flex items-center justify-between">
                                   <div className="flex items-center gap-3">
                                     <Checkbox 
                                       checked={selectedPreviews.has(preview.id)}
                                       onCheckedChange={(checked) => {
                                         const newSelection = new Set(selectedPreviews);
                                         if (checked) {
                                           newSelection.add(preview.id);
                                         } else {
                                           newSelection.delete(preview.id);
                                         }
                                         setSelectedPreviews(newSelection);
                                       }}
                                       className="border-slate-400"
                                     />
                                     <div className="flex-1">
                                       <h4 className="text-white font-medium mb-1">{preview.suggested_title}</h4>
                                       <p className="text-gray-300 text-sm mb-2">{preview.summary}</p>
                                       <div className="flex items-center gap-4 text-xs text-gray-400 mb-3">
                                         <span>Video: {preview.video_title}</span>
                                         <span>Channel: {preview.channel_name}</span>
                                         <span>Created: {new Date(preview.created_at).toLocaleDateString()}</span>
                                       </div>
                                       
                                        {/* Banner Generation Section */}
                                        <div className="pt-3 border-t border-white/10">
                                          <ArticleBannerPreview
                                            articleId={preview.id}
                                            articleTitle={preview.suggested_title}
                                            articleSummary={preview.summary}
                                            channelName={preview.channel_name}
                                            onBannerGenerated={(bannerUrl) => {
                                              console.log('Banner generated:', bannerUrl);
                                              toast({
                                                title: "Banner Generated",
                                                description: "Article banner has been created successfully",
                                              });
                                            }}
                                          />
                                        </div>
                                     </div>
                                   </div>
                                  <Button
                                    onClick={() => generateFullArticle(preview)}
                                    disabled={generatingArticle === preview.id}
                                    className="bg-blue-600 hover:bg-blue-700 text-white ml-4"
                                  >
                                    {generatingArticle === preview.id ? (
                                      <>
                                        <Clock className="w-4 h-4 mr-2 animate-spin" />
                                        Generating...
                                      </>
                                    ) : (
                                      <>
                                        <ArrowRight className="w-4 h-4 mr-2" />
                                        Generate Article
                                      </>
                                    )}
                                  </Button>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      )}
                    </div>
                  </TabsContent>

                  <TabsContent value="pending" className="mt-6">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-white mb-4">Generated Articles Ready for WordPress Publishing</h3>
                        {selectedPending.size > 0 && (
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-white">{selectedPending.size} selected</span>
                            <Button
                              onClick={bulkPublishArticles}
                              disabled={bulkPublishing}
                              className="bg-yellow-600 hover:bg-yellow-700"
                              size="sm"
                            >
                              <Upload className="w-4 h-4 mr-1" />
                              {bulkPublishing ? 'Publishing...' : 'Publish Selected'}
                            </Button>
                            <Button
                              onClick={() => bulkDeleteArticles(pendingArticles, setSelectedPending, selectedPending)}
                              disabled={bulkDeleting}
                              variant="destructive"
                              size="sm"
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              {bulkDeleting ? 'Deleting...' : 'Delete Selected'}
                            </Button>
                          </div>
                        )}
                      </div>
                      {pendingArticles.length === 0 ? (
                        <div className="text-center py-8">
                          <FileText className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                          <p className="text-gray-400">No articles ready for publishing</p>
                        </div>
                      ) : (
                        <div className="grid gap-4">
                          {pendingArticles.map((article) => (
                            <Card key={article.id} className="bg-white/5 border-white/10">
                              <CardContent className="p-4">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-3">
                                    <Checkbox 
                                      checked={selectedPending.has(article.id)}
                                      onCheckedChange={(checked) => {
                                        const newSelection = new Set(selectedPending);
                                        if (checked) {
                                          newSelection.add(article.id);
                                        } else {
                                          newSelection.delete(article.id);
                                        }
                                        setSelectedPending(newSelection);
                                      }}
                                      className="border-slate-400"
                                    />
                                     <div className="flex-1">
                                       <h4 className="text-white font-medium mb-1">{article.title}</h4>
                                       <p className="text-gray-300 text-sm mb-2">{article.excerpt}</p>
                                       <div className="flex items-center gap-4 text-xs text-gray-400 mb-3">
                                         <span>Channel: {article.channel_name}</span>
                                         <span>Created: {new Date(article.created_at).toLocaleDateString()}</span>
                                         <Badge variant="outline" className="text-yellow-400 border-yellow-400">
                                           {article.status}
                                         </Badge>
                                       </div>
                                       
                                       {/* Banner Generation Section */}
                                       <div className="pt-3 border-t border-white/10">
                                         <ArticleBannerPreview
                                           articleId={article.id}
                                           articleTitle={article.title}
                                           articleSummary={article.excerpt}
                                           channelName={article.channel_name}
                                           onBannerGenerated={(bannerUrl) => {
                                             console.log('Banner generated:', bannerUrl);
                                             toast({
                                               title: "Banner Generated",
                                               description: "Article banner has been created successfully",
                                             });
                                           }}
                                         />
                                       </div>
                                     </div>
                                  </div>
                                  <Button
                                    onClick={() => publishToWordPress(article)}
                                    disabled={publishingArticle === article.id}
                                    className="bg-yellow-600 hover:bg-yellow-700 text-white ml-4"
                                  >
                                    {publishingArticle === article.id ? (
                                      <>
                                        <Clock className="w-4 h-4 mr-2 animate-spin" />
                                        Publishing...
                                      </>
                                    ) : (
                                      <>
                                        <Upload className="w-4 h-4 mr-2" />
                                        Publish to WordPress
                                      </>
                                    )}
                                  </Button>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      )}
                    </div>
                  </TabsContent>

                  <TabsContent value="published" className="mt-6">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-white mb-4">Recently Published Articles</h3>
                        {selectedPublished.size > 0 && (
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-white">{selectedPublished.size} selected</span>
                            <Button
                              onClick={() => bulkDeleteArticles(publishedArticles, setSelectedPublished, selectedPublished)}
                              disabled={bulkDeleting}
                              variant="destructive"
                              size="sm"
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              {bulkDeleting ? 'Deleting...' : 'Delete Selected'}
                            </Button>
                          </div>
                        )}
                      </div>
                      {publishedArticles.length === 0 ? (
                        <div className="text-center py-8">
                          <CheckCircle className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                          <p className="text-gray-400">No recently published articles</p>
                        </div>
                      ) : (
                        <div className="grid gap-4">
                          {publishedArticles.map((article) => (
                            <Card key={article.id} className="bg-white/5 border-white/10">
                              <CardContent className="p-4">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-3">
                                    <Checkbox 
                                      checked={selectedPublished.has(article.id)}
                                      onCheckedChange={(checked) => {
                                        const newSelection = new Set(selectedPublished);
                                        if (checked) {
                                          newSelection.add(article.id);
                                        } else {
                                          newSelection.delete(article.id);
                                        }
                                        setSelectedPublished(newSelection);
                                      }}
                                      className="border-slate-400"
                                    />
                                    <div className="flex-1">
                                      <h4 className="text-white font-medium mb-1">{article.title}</h4>
                                      <p className="text-gray-300 text-sm mb-2">{article.excerpt}</p>
                                      <div className="flex items-center gap-4 text-xs text-gray-400">
                                        <span>Channel: {article.channel_name}</span>
                                        <span>Published: {article.published_at ? new Date(article.published_at).toLocaleDateString() : 'N/A'}</span>
                                        <Badge variant="outline" className="text-green-400 border-green-400">
                                          Published
                                        </Badge>
                                        {article.wordpress_post_id && (
                                          <Badge variant="outline" className="text-blue-400 border-blue-400">
                                            WP #{article.wordpress_post_id}
                                          </Badge>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      )}
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default PublishPending;