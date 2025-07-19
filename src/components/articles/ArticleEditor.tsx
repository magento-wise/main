import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { 
  Save, 
  Eye, 
  Send, 
  Sparkles, 
  Clock, 
  User, 
  Calendar,
  BookOpen,
  Target,
  Hash,
  FileText,
  Upload,
  Image as ImageIcon,
  Wand2,
  Check,
  AlertCircle,
  RefreshCw
} from 'lucide-react';

interface Article {
  id: string;
  title: string;
  content?: string;
  excerpt?: string;
  video_id?: string;
  channel_name?: string;
  status: 'draft' | 'pending' | 'approved' | 'published' | 'rejected';
  featured_image_url?: string;
  wordpress_post_id?: number;
  created_at: string;
  published_at?: string;
  enhanced_by?: string;
  enhanced_at?: string;
  workflow_stage?: string;
  final_approval_at?: string;
  customer_id: string;
}

interface ArticleEditorProps {
  article?: Article;
  onSave?: (article: Article) => void;
  onCancel?: () => void;
  mode?: 'create' | 'edit' | 'preview';
  customerId: string;
}

const ArticleEditor: React.FC<ArticleEditorProps> = ({
  article,
  onSave,
  onCancel,
  mode = 'edit',
  customerId
}) => {
  const [formData, setFormData] = useState({
    title: article?.title || '',
    content: article?.content || '',
    excerpt: article?.excerpt || '',
    status: article?.status || 'draft',
    featured_image_url: article?.featured_image_url || ''
  });
  
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [wordCount, setWordCount] = useState(0);
  const [readingTime, setReadingTime] = useState(0);
  const [isPreview, setIsPreview] = useState(mode === 'preview');
  const { toast } = useToast();

  useEffect(() => {
    // Calculate word count and reading time
    if (formData.content) {
      const words = formData.content.trim().split(/\s+/).length;
      setWordCount(words);
      setReadingTime(Math.ceil(words / 200)); // Assuming 200 words per minute reading speed
    } else {
      setWordCount(0);
      setReadingTime(0);
    }
  }, [formData.content]);

  const handleSave = async () => {
    if (!formData.title.trim()) {
      toast({
        title: "Title Required",
        description: "Please enter a title for your article.",
        variant: "destructive"
      });
      return;
    }

    setSaving(true);
    try {
      let result;
      
      if (article?.id) {
        // Update existing article
        const { data, error } = await supabase
          .from('articles')
          .update({
            title: formData.title,
            content: formData.content,
            excerpt: formData.excerpt,
            status: formData.status,
            featured_image_url: formData.featured_image_url,
            enhanced_at: new Date().toISOString()
          })
          .eq('id', article.id)
          .select()
          .single();

        if (error) throw error;
        result = data;
      } else {
        // Create new article
        const { data, error } = await supabase
          .from('articles')
          .insert({
            customer_id: customerId,
            title: formData.title,
            content: formData.content,
            excerpt: formData.excerpt,
            status: formData.status,
            featured_image_url: formData.featured_image_url,
            workflow_stage: 'draft'
          })
          .select()
          .single();

        if (error) throw error;
        result = data;
      }

      toast({
        title: "Article Saved",
        description: "Your article has been saved successfully.",
      });

      onSave?.(result);
    } catch (error) {
      console.error('Error saving article:', error);
      toast({
        title: "Save Failed",
        description: "Failed to save article. Please try again.",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAIEnhance = async () => {
    if (!formData.content) {
      toast({
        title: "No Content",
        description: "Please add content before enhancing.",
        variant: "destructive"
      });
      return;
    }

    setGenerating(true);
    try {
      // Call AI enhancement service
      const { data, error } = await supabase.functions.invoke('enhance-article', {
        body: {
          title: formData.title,
          content: formData.content,
          article_id: article?.id
        }
      });

      if (error) throw error;

      if (data.enhanced_content) {
        setFormData(prev => ({
          ...prev,
          content: data.enhanced_content,
          title: data.enhanced_title || prev.title,
          excerpt: data.enhanced_excerpt || prev.excerpt
        }));

        toast({
          title: "Article Enhanced",
          description: "Your article has been improved with AI.",
        });
      }
    } catch (error) {
      console.error('Error enhancing article:', error);
      toast({
        title: "Enhancement Failed",
        description: "Failed to enhance article. Please try again.",
        variant: "destructive"
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleApprove = async () => {
    if (!article?.id) return;

    console.log('🔄 ARTICLE EDITOR APPROVAL: Starting approval for article:', article.id);
    setSaving(true);
    
    try {
      // Log before update
      const { data: beforeUpdate } = await supabase
        .from('articles')
        .select('id, title, workflow_stage, final_approval_at')
        .eq('id', article.id)
        .single();
      
      console.log('🔄 ARTICLE EDITOR APPROVAL: Article state before update:', beforeUpdate);

      const { error } = await supabase
        .from('articles')
        .update({
          final_approval_at: new Date().toISOString(),
          workflow_stage: 'awaiting_banner_approval',
          status: 'approved'
        })
        .eq('id', article.id);

      if (error) {
        console.error('❌ ARTICLE EDITOR APPROVAL: Database update failed:', error);
        throw error;
      }

      // Log after update
      const { data: afterUpdate } = await supabase
        .from('articles')
        .select('id, title, workflow_stage, final_approval_at')
        .eq('id', article.id)
        .single();
      
      console.log('✅ ARTICLE EDITOR APPROVAL: Article state after update:', afterUpdate);

      toast({
        title: "Article Approved",
        description: "Article has been approved and moved to banner generation.",
      });

      console.log('✅ ARTICLE EDITOR APPROVAL: Approval completed successfully');
      onSave?.(article);
    } catch (error) {
      console.error('Error approving article:', error);
      toast({
        title: "Approval Failed",
        description: "Failed to approve article. Please try again.",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors = {
      draft: 'bg-gray-500/20 text-gray-400',
      pending: 'bg-yellow-500/20 text-yellow-400',
      approved: 'bg-green-500/20 text-green-400',
      published: 'bg-blue-500/20 text-blue-400',
      rejected: 'bg-red-500/20 text-red-400'
    };
    return colors[status] || colors.draft;
  };

  if (isPreview) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10 max-w-4xl mx-auto">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CardTitle className="text-white text-2xl">{formData.title}</CardTitle>
              <Badge className={getStatusColor(formData.status)}>
                {formData.status.charAt(0).toUpperCase() + formData.status.slice(1)}
              </Badge>
            </div>
            <Button
              onClick={() => setIsPreview(false)}
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10"
            >
              Edit
            </Button>
          </div>
          
          <div className="flex items-center gap-6 text-sm text-gray-300 mt-2">
            <div className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              {readingTime} min read
            </div>
            <div className="flex items-center gap-1">
              <FileText className="w-4 h-4" />
              {wordCount} words
            </div>
            {article?.channel_name && (
              <div className="flex items-center gap-1">
                <User className="w-4 h-4" />
                {article.channel_name}
              </div>
            )}
            <div className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              {new Date(article?.created_at || Date.now()).toLocaleDateString()}
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="p-6">
          {formData.excerpt && (
            <div className="mb-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <p className="text-blue-200 italic">{formData.excerpt}</p>
            </div>
          )}
          
          {formData.featured_image_url && (
            <img 
              src={formData.featured_image_url} 
              alt={formData.title}
              className="w-full max-w-2xl mx-auto rounded-lg mb-6"
            />
          )}
          
          <div className="prose prose-invert max-w-none">
            <div 
              className="text-gray-200 leading-relaxed"
              dangerouslySetInnerHTML={{ __html: formData.content.replace(/\n/g, '<br/>') }}
            />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-white">
              {mode === 'create' ? 'Create New Article' : 'Edit Article'}
            </h2>
            <div className="flex items-center gap-3">
              <Badge className={getStatusColor(formData.status)}>
                {formData.status.charAt(0).toUpperCase() + formData.status.slice(1)}
              </Badge>
              {wordCount > 0 && (
                <div className="text-sm text-gray-300">
                  {wordCount} words • {readingTime} min read
                </div>
              )}
            </div>
          </div>

          {/* Title */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Article Title
            </label>
            <Input
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Enter article title..."
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
            />
          </div>

          {/* Excerpt */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Article Excerpt
            </label>
            <Textarea
              value={formData.excerpt}
              onChange={(e) => setFormData(prev => ({ ...prev, excerpt: e.target.value }))}
              placeholder="Brief description of the article..."
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 h-20"
            />
          </div>

          {/* Featured Image */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Featured Image URL
            </label>
            <div className="flex gap-2">
              <Input
                value={formData.featured_image_url}
                onChange={(e) => setFormData(prev => ({ ...prev, featured_image_url: e.target.value }))}
                placeholder="https://example.com/image.jpg"
                className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 flex-1"
              />
              <Button variant="outline" className="border-white/20 text-white hover:bg-white/10">
                <ImageIcon className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Status */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Status
            </label>
            <Select value={formData.status} onValueChange={(value) => setFormData(prev => ({ ...prev, status: value as any }))}>
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-slate-900 border-white/10">
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="pending">Pending Review</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Content Editor */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center">
              <BookOpen className="w-5 h-5 mr-2" />
              Article Content
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button
                onClick={handleAIEnhance}
                disabled={generating}
                variant="outline"
                className="border-purple-500/20 text-purple-400 hover:bg-purple-500/20"
              >
                {generating ? (
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Wand2 className="w-4 h-4 mr-2" />
                )}
                AI Enhance
              </Button>
              <Button
                onClick={() => setIsPreview(true)}
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10"
              >
                <Eye className="w-4 h-4 mr-2" />
                Preview
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="p-6">
          <Textarea
            value={formData.content}
            onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
            placeholder="Write your article content here..."
            className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 min-h-96 resize-y"
          />
          
          {/* Content Stats */}
          {formData.content && (
            <div className="mt-4 flex items-center gap-6 text-sm text-gray-300">
              <div className="flex items-center gap-1">
                <Hash className="w-4 h-4" />
                Characters: {formData.content.length}
              </div>
              <div className="flex items-center gap-1">
                <FileText className="w-4 h-4" />
                Words: {wordCount}
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                Reading time: {readingTime} min
              </div>
              <div className="flex items-center gap-1">
                <Target className="w-4 h-4" />
                SEO: {wordCount > 300 ? 'Good' : 'Needs more content'}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Actions */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                onClick={handleSave}
                disabled={saving}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {saving ? (
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Save Article
              </Button>
              
              {article?.workflow_stage === 'awaiting_final_approval' && (
                <Button
                  onClick={handleApprove}
                  disabled={saving}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  <Check className="w-4 h-4 mr-2" />
                  Approve Article
                </Button>
              )}
            </div>
            
            <div className="flex items-center gap-3">
              {onCancel && (
                <Button
                  onClick={onCancel}
                  variant="outline"
                  className="border-white/20 text-white hover:bg-white/10"
                >
                  Cancel
                </Button>
              )}
              
              <Button
                variant="outline"
                className="border-blue-500/20 text-blue-400 hover:bg-blue-500/20"
              >
                <Send className="w-4 h-4 mr-2" />
                Publish
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ArticleEditor;