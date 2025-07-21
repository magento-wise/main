import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Play, Eye, X, Check } from 'lucide-react';
import { BulkSelectionProvider } from '@/contexts/BulkSelectionContext';
import { BulkActionBar } from '@/components/bulk/BulkActionBar';
import { BulkSelectionCheckbox, BulkSelectAllCheckbox } from '@/components/bulk/BulkSelectionCheckbox';
import { useBulkActions } from '@/hooks/useBulkActions';

interface Article {
  id: string;
  title: string;
  status: string;
  created_at: string;
  customer_id: string;
  channel_name: string;
  content?: string;
  excerpt?: string;
  featured_image_url?: string;
  video_title?: string;
  video_url?: string;
  preview_summary?: string;
  strategic_value?: string;
  strategic_fit?: string;
}

interface ArticlesTabProps {
  articlesData: Article[] | undefined;
  articlesLoading: boolean;
}

const ArticlesTabContent = ({ articlesData, articlesLoading }: ArticlesTabProps) => {
  const { bulkApprove, bulkReject, bulkDelete } = useBulkActions('awaiting_final_approval');

  const getStatusBadge = (status: string) => {
    const colors = {
      'pending': 'bg-yellow-500/20 text-yellow-400',
      'processing': 'bg-blue-500/20 text-blue-400',
      'completed': 'bg-green-500/20 text-green-400',
      'error': 'bg-red-500/20 text-red-400',
      'draft': 'bg-purple-500/20 text-purple-400',
      'published': 'bg-green-500/20 text-green-400'
    };
    return colors[status] || 'bg-gray-500/20 text-gray-400';
  };

  const allArticleIds = articlesData?.map(article => article.id) || [];

  return (
    <div className="space-y-6">
      {/* Header with Bulk Select All */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-2xl font-semibold text-white">Processing & Generation ({articlesData?.length || 0})</h2>
          {articlesData && articlesData.length > 0 && (
            <BulkSelectAllCheckbox allIds={allArticleIds} />
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="border-white/20 text-white hover:bg-white/10">
            <Eye className="w-4 h-4 mr-2" />
            View All
          </Button>
        </div>
      </div>

      {/* Bulk Action Bar */}
      <BulkActionBar
        onApprove={bulkApprove}
        onReject={bulkReject}
        onDelete={bulkDelete}
        showApprove={true}
        showReject={true}
        showDelete={false}
        showMoveToNext={false}
        stage="system_monitor"
      />

      {/* Articles Grid */}
      {articlesLoading ? (
        <div className="text-center py-12 text-gray-400">Loading articles...</div>
      ) : articlesData && articlesData.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {articlesData.map((article) => (
            <Card key={article.id} className="bg-slate-800/50 border-slate-700/50 overflow-hidden relative">
              {/* Bulk Selection Checkbox */}
              <BulkSelectionCheckbox 
                itemId={article.id} 
                variant="grid"
              />

              {/* Video Thumbnail */}
              <div className="relative h-48 bg-slate-900">
                {article.featured_image_url ? (
                  <img 
                    src={article.featured_image_url} 
                    alt={article.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex items-center justify-center w-full h-full bg-gradient-to-br from-slate-800 to-slate-900">
                    <Play className="w-12 h-12 text-slate-400" />
                  </div>
                )}
                
                {/* Status Badge */}
                <div className="absolute top-3 left-3">
                  <Badge className="bg-blue-600/90 text-white border-0 text-xs">
                    Processing & Generation
                  </Badge>
                </div>
                
                {/* Date */}
                <div className="absolute top-3 right-3 text-xs text-white/80 bg-black/30 px-2 py-1 rounded">
                  {new Date(article.created_at).toLocaleDateString()}
                </div>
              </div>

              <CardContent className="p-4 space-y-4">
                {/* Title and Channel */}
                <div>
                  <h3 className="text-white font-medium text-sm leading-tight line-clamp-2 mb-1">
                    {article.title}
                  </h3>
                  <p className="text-slate-400 text-xs">
                    {article.channel_name || 'Unknown Channel'}
                  </p>
                </div>

                {/* Original Video Info */}
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Play className="w-3 h-3" />
                  <span>ORIGINAL VIDEO</span>
                </div>
                
                <p className="text-slate-300 text-xs">
                  {article.video_title || article.title}
                </p>

                {/* Key Insights */}
                <div className="space-y-2 text-xs">
                  <p className="text-slate-300">
                    Key insights from {article.channel_name || 'video'} covering important topics and actionable strategies.
                  </p>
                </div>

                {/* Strategic Information */}
                {(article.strategic_fit || article.strategic_value) && (
                  <div className="space-y-3">
                    {/* Strategic Fit */}
                    {article.strategic_fit && (
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                          <span className="text-blue-400 text-xs font-medium">Strategic Fit:</span>
                          <span className="text-slate-400 text-xs">General Content</span>
                        </div>
                        <p className="text-slate-300 text-xs leading-relaxed ml-4">
                          This content aligns with your SEO-focused objectives and provides valuable insights for your audience.
                        </p>
                      </div>
                    )}
                    
                    {/* Strategic Value */}
                    {article.strategic_value && (
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                          <span className="text-green-400 text-xs font-medium">Strategic Value:</span>
                        </div>
                        <p className="text-slate-300 text-xs leading-relaxed ml-4">
                          This content is crucial for professionals looking to optimize their operational efficiency and reduce the burden on their teams.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-2 pt-2">
                  <Button 
                    size="sm" 
                    className="flex-1 h-8 text-xs bg-white text-slate-900 hover:bg-slate-100"
                  >
                    <Check className="w-3 h-3 mr-1" />
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline"
                    className="flex-1 h-8 text-xs border-slate-600 text-slate-300 hover:bg-slate-700"
                  >
                    <X className="w-3 h-3 mr-1" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 text-slate-400">No articles found</div>
      )}
    </div>
  );
};

export const ArticlesTab = ({ articlesData, articlesLoading }: ArticlesTabProps) => {
  return (
    <BulkSelectionProvider>
      <ArticlesTabContent articlesData={articlesData} articlesLoading={articlesLoading} />
    </BulkSelectionProvider>
  );
};