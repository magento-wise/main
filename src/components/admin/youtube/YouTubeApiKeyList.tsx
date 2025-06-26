
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Trash2 } from 'lucide-react';

interface ApiKey {
  id: string;
  api_key: string;
  is_active: boolean;
  daily_quota_used: number;
  daily_quota_limit: number;
}

interface YouTubeApiKeyListProps {
  apiKeys: ApiKey[];
  onDelete: (keyId: string) => void;
  deletingKeyId: string | null;
}

export const YouTubeApiKeyList = ({ apiKeys, onDelete, deletingKeyId }: YouTubeApiKeyListProps) => {
  if (!apiKeys || apiKeys.length === 0) {
    return null;
  }

  return (
    <div className="mt-4">
      <h4 className="text-white font-medium mb-2">Active API Keys:</h4>
      <div className="space-y-2">
        {apiKeys.map((key) => (
          <div key={key.id} className="flex items-center justify-between p-2 bg-white/5 rounded">
            <div className="flex items-center space-x-3">
              <span className="text-white font-mono text-sm">
                {key.api_key.substring(0, 8)}...{key.api_key.substring(key.api_key.length - 4)}
              </span>
              <Badge variant={key.is_active ? "default" : "secondary"}>
                {Math.round((key.daily_quota_used / key.daily_quota_limit) * 100)}% used
              </Badge>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(key.id)}
              disabled={deletingKeyId === key.id}
              className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
};
