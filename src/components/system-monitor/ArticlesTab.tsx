
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface Article {
  id: string;
  title: string;
  status: string;
  created_at: string;
  customer_id: string;
  channel_name: string;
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
          <div className="space-y-3">
            {articlesData.map((article) => (
              <div
                key={article.id}
                className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <Badge className={getStatusBadge(article.status)}>
                      {article.status}
                    </Badge>
                    <div>
                      <p className="text-white font-medium">{article.title}</p>
                      <p className="text-gray-400 text-sm">
                        {article.channel_name || 'Unknown Channel'}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="text-right text-sm text-gray-400">
                  <p>{new Date(article.created_at).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-400">No articles found</div>
        )}
      </CardContent>
    </Card>
  );
};
