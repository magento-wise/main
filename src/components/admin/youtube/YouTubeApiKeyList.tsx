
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
      <div className="space-y-1">
        {apiKeys.map((key) => (
          <div key={key.id} className="bg-white/5 rounded p-3">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center space-x-2">
                <span className="text-white font-mono text-xs">
                  {key.api_key.substring(0, 4)}•••••{key.api_key.substring(key.api_key.length - 4)}
                </span>
                <Badge variant={key.is_active ? "default" : "secondary"} className="text-xs px-1.5 py-0">
                  {Math.round((key.daily_quota_used / key.daily_quota_limit) * 100)}% used
                </Badge>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDelete(key.id)}
                disabled={deletingKeyId === key.id}
                className="text-red-400 hover:text-red-300 hover:bg-red-500/10 h-6 w-6 p-0"
              >
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
            <div className="text-xs text-white/60">
              Added: {new Date().toLocaleDateString()} • Status: {key.is_active ? 'Active' : 'Inactive'}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
