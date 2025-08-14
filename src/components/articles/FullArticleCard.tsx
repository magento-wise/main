import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Eye, 
  Edit, 
  Send, 
  ArrowRight, 
  Clock, 
  FileText,
  Target,
  Star,
  Zap
} from 'lucide-react';
import { createSafeHTML } from '@/utils/htmlSanitizer';

interface FullArticleCardProps {
  article: {
    id: string;
    title: string;
    content: string;
    excerpt: string;
    status: string;
    created_at: string;
    analytics_data: {
      word_count: number;
      quality_score: number;
      generation_method?: string;
    };
    workflow_stage: string;
  };
  strategySettings?: {
    contentLength?: string;
  };
  onEdit?: (id: string) => void;
  onPublish?: (id: string) => void;
  onNextStage?: (id: string) => void;
}

const FullArticleCard: React.FC<FullArticleCardProps> = ({
  article,
  strategySettings,
  onEdit,
  onPublish,
  onNextStage
}) => {
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  const wordCount = article.analytics_data?.word_count || 0;
  const readTimeMinutes = Math.ceil(wordCount / 200); // Average reading speed
  const qualityScore = article.analytics_data?.quality_score || 0;
  
  // Calculate SEO score based on actual content length from strategy settings
  const calculateSEOScore = (content: string, targetLength?: string) => {
    let score = 60; // Base score
    
    // Check for headings
    if (content.includes('#') || content.includes('<h')) score += 15;
    
    // Check for appropriate length based on strategy settings
    const getTargetRange = (length?: string) => {
      switch (length) {
        case 'short': return { min: 500, max: 800 };
        case 'middle': 
        case 'medium': return { min: 800, max: 1200 };
        case 'long': return { min: 1200, max: 2500 };
        default: return { min: 800, max: 1200 }; // Default to medium
      }
    };
    
    const range = getTargetRange(targetLength);
    if (wordCount >= range.min && wordCount <= range.max) score += 15;
    
    // Check for proper structure
    if (content.includes('Introduction') || content.includes('Conclusion')) score += 10;
    
    return Math.min(score, 100);
  };

  const seoScore = calculateSEOScore(article.content, strategySettings?.contentLength);

  return (
    <>
      <Card className="bg-gradient-to-br from-slate-800/90 to-slate-900/90 border-cyan-500/30 shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/30 transition-all duration-300">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <Badge className="bg-cyan-500/20 text-cyan-300 border-cyan-500/30 mb-2">
                ✅ Generation Complete
              </Badge>
              <CardTitle className="text-slate-100 text-lg font-semibold leading-tight">
                {article.title}
              </CardTitle>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Article Preview */}
          <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700/50">
            <div className="text-slate-300 text-sm leading-relaxed">
              {article.excerpt || article.content?.substring(0, 300) + '...'}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowPreviewModal(true)}
              className="mt-2 text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 text-xs"
            >
              ▼ Read Full Article
            </Button>
          </div>

          {/* Article Metrics */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-800/30 rounded-lg p-3 border border-slate-700/30">
              <div className="flex items-center gap-2 mb-1">
                <FileText className="w-4 h-4 text-slate-400" />
                <span className="text-xs text-slate-400">Word Count</span>
              </div>
              <span className="text-slate-200 font-semibold">
                {wordCount.toLocaleString()}
              </span>
            </div>

            <div className="bg-slate-800/30 rounded-lg p-3 border border-slate-700/30">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="w-4 h-4 text-slate-400" />
                <span className="text-xs text-slate-400">Read Time</span>
              </div>
              <span className="text-slate-200 font-semibold">
                {readTimeMinutes} minutes
              </span>
            </div>

            <div className="bg-slate-800/30 rounded-lg p-3 border border-slate-700/30">
              <div className="flex items-center gap-2 mb-1">
                <Star className="w-4 h-4 text-slate-400" />
                <span className="text-xs text-slate-400">Quality Score</span>
              </div>
              <span className="text-green-400 font-semibold">
                {qualityScore}%
              </span>
            </div>

            <div className="bg-slate-800/30 rounded-lg p-3 border border-slate-700/30">
              <div className="flex items-center gap-2 mb-1">
                <Target className="w-4 h-4 text-slate-400" />
                <span className="text-xs text-slate-400">SEO Score</span>
              </div>
              <span className="text-blue-400 font-semibold">
                {seoScore}%
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowPreviewModal(true)}
              className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-700/50"
            >
              <Eye className="w-4 h-4 mr-2" />
              Preview Full
            </Button>
            
            {onEdit && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onEdit(article.id)}
                className="border-slate-600 text-slate-300 hover:bg-slate-700/50"
              >
                <Edit className="w-4 h-4" />
              </Button>
            )}

            {onPublish && (
              <Button
                size="sm"
                onClick={() => onPublish(article.id)}
                className="bg-cyan-600 hover:bg-cyan-700 text-white"
              >
                <Send className="w-4 h-4 mr-2" />
                Publish
              </Button>
            )}

            {onNextStage && (
              <Button
                size="sm"
                onClick={() => onNextStage(article.id)}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                <ArrowRight className="w-4 h-4" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Full Article Preview Modal */}
      <Dialog open={showPreviewModal} onOpenChange={setShowPreviewModal}>
        <DialogContent className="max-w-4xl max-h-[80vh] bg-slate-900 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-slate-100 text-xl">
              {article.title}
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Full article preview with content and analytics
            </DialogDescription>
            <div className="flex gap-4 text-sm text-slate-400">
              <span>{wordCount.toLocaleString()} words</span>
              <span>•</span>
              <span>{readTimeMinutes} min read</span>
              <span>•</span>
              <span>Quality: {qualityScore}%</span>
              <span>•</span>
              <span>SEO: {seoScore}%</span>
            </div>
          </DialogHeader>
          
          <ScrollArea className="h-[60vh] mt-4">
            <div className="prose prose-slate prose-invert max-w-none">
              <div 
                className="text-slate-300 leading-relaxed whitespace-pre-line"
                dangerouslySetInnerHTML={{ __html: createSafeHTML(
                  article.content
                    ?.replace(/\n\n/g, '</p><p>')
                    ?.replace(/^/, '<p>')
                    ?.replace(/$/, '</p>')
                    || ''
                ) }}
              />
            </div>
          </ScrollArea>

          <div className="flex gap-2 pt-4 border-t border-slate-700">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onEdit?.(article.id)}
              className="border-slate-600 text-slate-300 hover:bg-slate-700/50"
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit Article
            </Button>
            
            <Button
              size="sm"
              onClick={() => {
                onPublish?.(article.id);
                setShowPreviewModal(false);
              }}
              className="bg-cyan-600 hover:bg-cyan-700 text-white"
            >
              <Send className="w-4 h-4 mr-2" />
              Publish Now
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowPreviewModal(false)}
              className="text-slate-400 hover:text-slate-300"
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default FullArticleCard;