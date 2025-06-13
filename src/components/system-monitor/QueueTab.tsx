
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface QueueItem {
  id: string;
  video_title: string;
  channel: string;
  status: string;
  priority: number;
  created_at: string;
  scheduled_for: string;
  retry_count: number;
}

interface QueueTabProps {
  queueData: QueueItem[] | undefined;
  queueLoading: boolean;
}

export const QueueTab = ({ queueData, queueLoading }: QueueTabProps) => {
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
        <CardTitle className="text-white">Content Processing Queue</CardTitle>
        <CardDescription className="text-gray-300">
          Videos being processed for article generation
        </CardDescription>
      </CardHeader>
      <CardContent>
        {queueLoading ? (
          <div className="text-center py-8 text-gray-400">Loading queue...</div>
        ) : queueData && queueData.length > 0 ? (
          <div className="space-y-3">
            {queueData.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <Badge className={getStatusBadge(item.status)}>
                      {item.status}
                    </Badge>
                    <div>
                      <p className="text-white font-medium">
                        {item.video_title || 'Untitled'}
                      </p>
                      <p className="text-gray-400 text-sm">
                        {item.channel} • Priority: {item.priority}
                        {item.retry_count > 0 && ` • Retries: ${item.retry_count}`}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="text-right text-sm text-gray-400">
                  <p>Created: {new Date(item.created_at).toLocaleString()}</p>
                  <p>Scheduled: {new Date(item.scheduled_for).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-400">No items in queue</div>
        )}
      </CardContent>
    </Card>
  );
};
