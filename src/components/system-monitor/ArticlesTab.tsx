
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Play, Eye, X, Check } from 'lucide-react';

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

export const ArticlesTab = ({ articlesData, articlesLoading }: ArticlesTabProps) => {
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

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white">Recent Articles</CardTitle>
        <CardDescription className="text-gray-300">
          Latest generated articles
        </CardDescription>
      </CardHeader>
      <CardContent>
        {articlesLoading ? (
          <div className="text-center py-8 text-gray-400">Loading articles...</div>
        ) : articlesData && articlesData.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {articlesData.map((article) => (
              <Card key={article.id} className="bg-white/5 border-white/10 overflow-hidden">
                {/* Thumbnail/Banner */}
                <div className="relative h-48 bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                  {article.featured_image_url ? (
                    <img 
                      src={article.featured_image_url} 
                      alt={article.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex items-center justify-center w-full h-full">
                      <Play className="w-12 h-12 text-white/50" />
                      <span className="ml-2 text-white/70 font-medium">Recording</span>
                    </div>
                  )}
                  <div className="absolute top-2 left-2">
                    <Badge className={getStatusBadge(article.status)}>
                      {article.status}
                    </Badge>
                  </div>
                  <div className="absolute top-2 right-2 text-xs text-white/70 bg-black/30 px-2 py-1 rounded">
                    {new Date(article.created_at).toLocaleDateString()}
                  </div>
                </div>

                <CardContent className="p-4 space-y-4">
                  {/* Title and Channel */}
                  <div>
                    <h3 className="text-white font-semibold text-sm leading-tight line-clamp-2">
                      {article.title}
                    </h3>
                    <p className="text-gray-400 text-xs mt-1">
                      {article.channel_name || 'Unknown Channel'}
                    </p>
                  </div>

                  {/* Content Preview */}
                  {(article.excerpt || article.preview_summary) && (
                    <div className="space-y-2">
                      <p className="text-gray-300 text-xs leading-relaxed line-clamp-3">
                        {article.excerpt || article.preview_summary}
                      </p>
                    </div>
                  )}

                  {/* Strategic Information */}
                  {(article.strategic_fit || article.strategic_value) && (
                    <div className="space-y-3">
                      {article.strategic_fit && (
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                            <span className="text-blue-400 text-xs font-medium">Strategic Fit:</span>
                          </div>
                          <p className="text-gray-300 text-xs leading-relaxed">
                            {article.strategic_fit}
                          </p>
                        </div>
                      )}
                      
                      {article.strategic_value && (
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                            <span className="text-green-400 text-xs font-medium">Strategic Value:</span>
                          </div>
                          <p className="text-gray-300 text-xs leading-relaxed">
                            {article.strategic_value}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex gap-2 pt-2">
                    <Button size="sm" variant="outline" className="flex-1 h-8 text-xs border-white/20 hover:bg-white/10">
                      <Eye className="w-3 h-3 mr-1" />
                      View
                    </Button>
                    <Button size="sm" variant="outline" className="flex-1 h-8 text-xs border-white/20 hover:bg-white/10">
                      <Check className="w-3 h-3 mr-1" />
                      Approve
                    </Button>
                    <Button size="sm" variant="outline" className="h-8 px-2 border-white/20 hover:bg-red-500/20">
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-400">No articles found</div>
        )}
      </CardContent>
    </Card>
  );
};
