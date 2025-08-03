import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  AlertTriangle, 
  Eye, 
  EyeOff, 
  Trash2, 
  TestTube 
} from 'lucide-react';

interface APIKeyTableProps {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  keys: any[];
  isLoading: boolean;
  onDelete: (keyId: string) => void;
  onTest?: (keyId: string) => void;
  showKeys: Record<string, boolean>;
  onToggleShowKey: (keyId: string) => void;
  testingKey?: string | null;
}

export const APIKeyTable: React.FC<APIKeyTableProps> = ({
  title,
  icon: Icon,
  color,
  keys,
  isLoading,
  onDelete,
  onTest,
  showKeys,
  onToggleShowKey,
  testingKey
}) => {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'rate_limited': return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'failed': return <XCircle className="h-4 w-4 text-red-500" />;
      case 'disabled': return <AlertTriangle className="h-4 w-4 text-gray-500" />;
      default: return <AlertTriangle className="h-4 w-4 text-gray-500" />;
    }
  };

  const maskApiKey = (key: string) => {
    if (key.length <= 8) return '*'.repeat(key.length);
    return key.substring(0, 4) + '*'.repeat(Math.max(0, key.length - 8)) + key.substring(key.length - 4);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'rate_limited': return 'bg-yellow-100 text-yellow-800';
      case 'failed': return 'bg-red-100 text-red-800';
      case 'disabled': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <Card className="bg-white/95 shadow-xl">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${color} shadow-md`}>
              <Icon className="h-5 w-5 text-white" />
            </div>
            <CardTitle className="text-gray-900 font-bold">{title}</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading {title.toLowerCase()}...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/95 shadow-xl">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${color} shadow-md`}>
              <Icon className="h-5 w-5 text-white" />
            </div>
            <div>
              <CardTitle className="flex items-center gap-2 text-gray-900 font-bold">
                {title}
                <Badge variant="outline" className="font-semibold">
                  {keys.length} key{keys.length !== 1 ? 's' : ''}
                </Badge>
              </CardTitle>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {keys.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No {title.toLowerCase()} configured yet
          </div>
        ) : (
          <div className="space-y-3">
            {keys.map((key) => (
              <div key={key.id} className="p-4 bg-gray-50 rounded-lg border">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    {getStatusIcon(key.status)}
                    <Badge className={getStatusColor(key.status)}>
                      {key.status}
                    </Badge>
                    {key.notes && (
                      <span className="text-sm text-gray-600">{key.notes}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {onTest && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onTest(key.id)}
                        disabled={testingKey === key.id}
                        className="border-gray-300 hover:border-gray-400"
                      >
                        <TestTube className={`h-4 w-4 ${testingKey === key.id ? 'animate-spin' : ''}`} />
                        Test
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onToggleShowKey(key.id)}
                      className="border-gray-300 hover:border-gray-400"
                    >
                      {showKeys[key.id] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onDelete(key.id)}
                      className="border-red-300 hover:border-red-400 text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div>
                    <span className="text-sm font-medium text-gray-700">API Key:</span>
                    <code className="ml-2 text-sm bg-gray-100 px-2 py-1 rounded font-mono">
                      {showKeys[key.id] ? key.api_key : maskApiKey(key.api_key)}
                    </code>
                  </div>

                  {key.quota_percentage !== undefined && (
                    <div>
                      <div className="flex justify-between text-sm text-gray-600 mb-1">
                        <span>Daily Quota Usage</span>
                        <span>{key.daily_quota_used?.toLocaleString()} / {key.daily_quota_limit?.toLocaleString()}</span>
                      </div>
                      <Progress value={key.quota_percentage} className="h-2" />
                    </div>
                  )}

                  {key.last_used_at && (
                    <div className="text-sm text-gray-600">
                      <span className="font-medium">Last used:</span> {new Date(key.last_used_at).toLocaleString()}
                    </div>
                  )}

                  {key.error_count > 0 && (
                    <div className="text-sm text-red-600">
                      <span className="font-medium">Error count:</span> {key.error_count}
                    </div>
                  )}

                  {key.model_preference && (
                    <div className="text-sm text-gray-600">
                      <span className="font-medium">Preferred model:</span> {key.model_preference}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};