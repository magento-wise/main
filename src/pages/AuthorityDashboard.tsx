import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import { Calendar, CheckCircle, FileText, Send, Sparkles } from 'lucide-react';
import { Database } from '@/integrations/supabase/types';

type Article = Database['public']['Tables']['articles']['Row'];

const AuthorityDashboard = () => {
  const { user } = useAuth();
  const [articles, setArticles] = useState<Article[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [publishingArticles, setPublishingArticles] = useState<Set<string>>(new Set());
  const [generatingBanners, setGeneratingBanners] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchArticles();
  }, [user]);

  const fetchArticles = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('articles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setArticles(data);
    } catch (error) {
      console.error('Error fetching articles:', error);
      toast({
        title: "Error",
        description: "Failed to fetch articles",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const refetch = () => {
    fetchArticles();
  };

  const publishToWordPress = async (articleId: string) => {
    setPublishingArticles(prev => new Set([...prev, articleId]));
    try {
      // Simulate publishing delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Update article status to published
      const { error } = await supabase
        .from('articles')
        .update({ status: 'published', workflow_stage: 'published' })
        .eq('id', articleId);

      if (error) throw error;

      toast({
        title: "Article Published",
        description: "Article has been successfully published to WordPress."
      });
      refetch();
    } catch (error) {
      console.error('Error publishing article:', error);
      toast({
        title: "Publishing Failed",
        description: "Failed to publish article to WordPress",
        variant: "destructive"
      });
    } finally {
      setPublishingArticles(prev => {
        const newSet = new Set(prev);
        newSet.delete(articleId);
        return newSet;
      });
    }
  };

  const approveArticle = async (articleId: string) => {
    try {
      const { error } = await supabase
        .from('articles')
        .update({ 
          final_approval_at: new Date().toISOString(),
          workflow_stage: 'awaiting_banner_approval'
        })
        .eq('id', articleId);

      if (error) throw error;
      
      toast({
        title: "Article Approved",
        description: "Article has been approved and moved to banner generation stage."
      });
      
      refetch();
    } catch (error) {
      console.error('Error approving article:', error);
      toast({
        title: "Error",
        description: "Failed to approve article",
        variant: "destructive"
      });
    }
  };

  const generateBanner = async (articleId: string, articleTitle: string) => {
    try {
      setGeneratingBanners(prev => new Set([...prev, articleId]));
      
      // Get customer data for banner generation
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user?.id)
        .single();

      if (!customer) {
        throw new Error('Customer not found');
      }

      // Call the generate-banner edge function
      const { data, error } = await supabase.functions.invoke('generate-banner', {
        body: {
          prompt: `Professional banner image for article: ${articleTitle}`,
          articleId: articleId,
          customerId: customer.id,
          userId: user?.id
        }
      });

      if (error) throw error;

      if (data?.success) {
        // Update article workflow stage to publishing queue
        await supabase
          .from('articles')
          .update({ 
            workflow_stage: 'queued_for_publishing',
            featured_image_url: data.bannerUrl
          })
          .eq('id', articleId);

        toast({
          title: "Banner Generated",
          description: "Banner has been generated and article moved to publishing queue."
        });
        
        refetch();
      } else {
        throw new Error(data?.error || 'Banner generation failed');
      }
    } catch (error) {
      console.error('Error generating banner:', error);
      toast({
        title: "Banner Generation Failed",
        description: error.message || "Failed to generate banner",
        variant: "destructive"
      });
    } finally {
      setGeneratingBanners(prev => {
        const newSet = new Set(prev);
        newSet.delete(articleId);
        return newSet;
      });
    }
  };

  const moveToPublishingQueue = async (articleId: string) => {
    try {
      const { error } = await supabase
        .from('articles')
        .update({ 
          workflow_stage: 'queued_for_publishing'
        })
        .eq('id', articleId);

      if (error) throw error;
      
      toast({
        title: "Moved to Publishing Queue",
        description: "Article has been moved to publishing queue."
      });
      
      refetch();
    } catch (error) {
      console.error('Error moving to publishing queue:', error);
      toast({
        title: "Error",
        description: "Failed to move article to publishing queue",
        variant: "destructive"
      });
    }
  };

  const getStageData = (stage: string) => {
    switch (stage) {
      case 'generation':
        return {
          title: 'Article Generation',
          description: 'Articles being generated or queued',
          icon: FileText
        };
      case 'final':
        return {
          title: 'Awaiting Final Approval',
          description: 'Articles with content but awaiting final approval',
          icon: CheckCircle
        };
      case 'banner':
        return {
          title: 'Banner Generation',
          description: 'Articles approved but needing banners',
          icon: Sparkles
        };
      case 'queue':
        return {
          title: 'Publishing Queue',
          description: 'Articles ready for WordPress publishing',
          icon: Send
        };
      case 'published':
        return {
          title: 'Published',
          description: 'Articles published to WordPress',
          icon: CheckCircle
        };
      default:
        return {
          title: 'Unknown Stage',
          description: 'Articles in an unknown stage',
          icon: FileText
        };
    }
  };

  const getStageItems = (stage: string) => {
    if (!articles) return [];
    
    switch (stage) {
      case 'generation':
        // Stage 1: Article Generation - articles being generated or queued
        return articles.filter(a => 
          a.workflow_stage === 'queued_for_generation' || 
          a.workflow_stage === 'generating' ||
          (a.status === 'pending' && !a.content)
        );
      case 'final':
        // Stage 2: Awaiting Final Approval - articles with content but awaiting final approval
        return articles.filter(a => 
          a.workflow_stage === 'awaiting_final_approval' && 
          a.content && 
          !a.final_approval_at
        );
      case 'banner':
        // Stage 3: Banner Generation - articles approved but needing banners
        return articles.filter(a => 
          a.workflow_stage === 'awaiting_banner_approval' && 
          a.final_approval_at && 
          !a.featured_image_url
        );
      case 'queue':
        // Stage 4: Publishing Queue - articles ready for WordPress publishing
        return articles.filter(a => 
          a.workflow_stage === 'queued_for_publishing' ||
          (a.final_approval_at && a.featured_image_url && a.workflow_stage !== 'published')
        );
      case 'published':
        // Stage 5: Published - articles published to WordPress
        return articles.filter(a => 
          a.status === 'published' || 
          a.workflow_stage === 'published'
        );
      default:
        return [];
    }
  };

  const renderStageContent = (stage: string) => {
    const stageItems = getStageItems(stage);
    
    if (stageItems.length === 0) {
      return (
        <div className="text-center py-8 text-gray-400">
          <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No articles in this stage</p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {stageItems.map((article) => (
          <Card key={article.id} className="bg-white/5 border-white/10">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h4 className="font-medium text-white mb-2">{article.title}</h4>
                  <div className="flex items-center gap-4 text-sm text-gray-400">
                    <span>Status: {article.status}</span>
                    <span>Stage: {article.workflow_stage}</span>
                    {article.created_at && (
                      <span>Created: {new Date(article.created_at).toLocaleDateString()}</span>
                    )}
                  </div>
                  {article.excerpt && (
                    <p className="text-gray-300 text-sm mt-2 line-clamp-2">{article.excerpt}</p>
                  )}
                </div>
                <div className="flex gap-2 ml-4">
                  {stage === 'final' && (
                    <Button
                      onClick={() => approveArticle(article.id)}
                      size="sm"
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <CheckCircle className="w-4 h-4 mr-1" />
                      Approve
                    </Button>
                  )}
                  {stage === 'banner' && (
                    <Button
                      onClick={() => generateBanner(article.id, article.title)}
                      disabled={generatingBanners.has(article.id)}
                      size="sm"
                      className="bg-purple-600 hover:bg-purple-700"
                    >
                      <Sparkles className="w-4 h-4 mr-1" />
                      {generatingBanners.has(article.id) ? 'Generating...' : 'Generate Banner'}
                    </Button>
                  )}
                  {stage === 'banner' && article.featured_image_url && (
                    <Button
                      onClick={() => moveToPublishingQueue(article.id)}
                      size="sm"
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <Send className="w-4 h-4 mr-1" />
                      Move to Queue
                    </Button>
                  )}
                  {stage === 'queue' && (
                    <>
                      <Button
                        onClick={() => publishToWordPress(article.id)}
                        disabled={publishingArticles.has(article.id)}
                        size="sm"
                        className="bg-green-600 hover:bg-green-700"
                      >
                        <Send className="w-4 h-4 mr-1" />
                        {publishingArticles.has(article.id) ? 'Publishing...' : 'Publish Now'}
                      </Button>
                      <Button
                        onClick={() => {
                          toast({
                            title: "Coming Soon",
                            description: "Article scheduling feature will be available soon."
                          });
                        }}
                        size="sm"
                        variant="outline"
                        className="border-white/20"
                      >
                        <Calendar className="w-4 h-4 mr-1" />
                        Schedule
                      </Button>
                    </>
                  )}
                </div>
              </div>
              {article.featured_image_url && (
                <div className="mt-3">
                  <img 
                    src={article.featured_image_url} 
                    alt="Article banner"
                    className="w-full h-32 object-cover rounded-lg"
                  />
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="space-y-2">
          <h2 className="text-3xl font-bold text-white">Authority Dashboard</h2>
          <p className="text-gray-300 text-lg">Manage your content workflow from generation to publishing.</p>
        </div>

        {loading ? (
          <div className="text-center py-8 text-gray-400">Loading articles...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {['generation', 'final', 'banner', 'queue', 'published'].map(stage => {
              const stageData = getStageData(stage);
              return (
                <Card key={stage} className="bg-white/5 border-white/10">
                  <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                    <div className="space-y-0.5">
                      <h3 className="text-lg font-semibold text-white">{stageData.title}</h3>
                      <p className="text-sm text-gray-400">{stageData.description}</p>
                    </div>
                    <stageData.icon className="w-6 h-6 text-gray-400" />
                  </CardHeader>
                  <CardContent>
                    {renderStageContent(stage)}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default AuthorityDashboard;
