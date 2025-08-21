import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Loader2, FileText, CheckCircle, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

export const ManualArticleGenerator = () => {
  const { user } = useAuth();
  const [isGenerating, setIsGenerating] = useState(false);
  const [previewId, setPreviewId] = useState('');
  const [articleTitle, setArticleTitle] = useState('');
  const [articleContent, setArticleContent] = useState('');
  const [result, setResult] = useState<any>(null);

  const generateArticleManually = async () => {
    if (!user || !previewId || !articleTitle || !articleContent) {
      toast({
        title: "Missing Information",
        description: "Please fill in all fields",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);
    setResult(null);

    try {
      // Get customer data
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (customerError || !customer) {
        throw new Error('Customer not found');
      }

      // Get preview data
      const { data: preview, error: previewError } = await supabase
        .from('article_previews')
        .select('*')
        .eq('id', previewId)
        .single();

      if (previewError || !preview) {
        throw new Error('Preview not found');
      }

      // Create the article directly
      const { data: article, error: articleError } = await supabase
        .from('articles')
        .insert({
          user_id: customer.id,
          preview_id: previewId,
          title: articleTitle,
          content: articleContent,
          video_id: preview.video_id,
          channel_name: preview.channel_name,
          workflow_stage: 'awaiting_final_approval',
          status: 'completed',
          generated_at: new Date().toISOString(),
          enhanced_by: 'manual_generation',
          enhanced_at: new Date().toISOString()
        })
        .select()
        .single();

      if (articleError) {
        throw articleError;
      }

      // Update the preview to link to the article
      await supabase
        .from('article_previews')
        .update({
          generation_article_id: article.id,
          moved_to_generation_at: new Date().toISOString()
        })
        .eq('id', previewId);

      setResult({
        success: true,
        article: article,
        message: 'Article created successfully and moved to "Awaiting Final Approval"'
      });

      toast({
        title: "Article Generated!",
        description: "Article has been created and moved to the final approval stage.",
        variant: "default"
      });

    } catch (error: any) {
      console.error('Manual generation error:', error);
      setResult({
        success: false,
        error: error.message
      });
      
      toast({
        title: "Generation Failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Card className="bg-gray-800/50 backdrop-blur-md border-gray-700">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <FileText className="w-5 h-5" />
          Manual Article Generator
        </CardTitle>
        <p className="text-gray-300 text-sm">
          Create articles manually when Edge Functions are down
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="previewId" className="text-white">Preview ID</Label>
          <Input
            id="previewId"
            value={previewId}
            onChange={(e) => setPreviewId(e.target.value)}
            placeholder="Enter the preview ID to generate article for"
            className="bg-gray-700/50 border-gray-600 text-white"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="articleTitle" className="text-white">Article Title</Label>
          <Input
            id="articleTitle"
            value={articleTitle}
            onChange={(e) => setArticleTitle(e.target.value)}
            placeholder="Enter the article title"
            className="bg-gray-700/50 border-gray-600 text-white"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="articleContent" className="text-white">Article Content</Label>
          <Textarea
            id="articleContent"
            value={articleContent}
            onChange={(e) => setArticleContent(e.target.value)}
            placeholder="Enter the full article content..."
            rows={10}
            className="bg-gray-700/50 border-gray-600 text-white"
          />
        </div>

        <Button 
          onClick={generateArticleManually}
          disabled={isGenerating || !previewId || !articleTitle || !articleContent}
          className="w-full"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Generating Article...
            </>
          ) : (
            'Generate Article Manually'
          )}
        </Button>

        {result && (
          <div className={`p-4 rounded-md ${
            result.success 
              ? 'bg-green-900/20 border border-green-700' 
              : 'bg-red-900/20 border border-red-700'
          }`}>
            <div className="flex items-center gap-2 mb-2">
              {result.success ? (
                <CheckCircle className="w-4 h-4 text-green-500" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-500" />
              )}
              <span className={`font-medium ${
                result.success ? 'text-green-300' : 'text-red-300'
              }`}>
                {result.success ? 'Success' : 'Error'}
              </span>
            </div>
            <p className={`text-sm ${
              result.success ? 'text-green-200' : 'text-red-200'
            }`}>
              {result.message || result.error}
            </p>
            {result.article && (
              <div className="mt-2 text-xs text-green-300">
                Article ID: {result.article.id}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}; 