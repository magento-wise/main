import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RefreshCw, TrendingUp, Activity, CheckCircle, AlertTriangle } from 'lucide-react';

interface PipelineStats {
  total: number;
  processing: number;
  published: number;
  failed: number;
  last24h: {
    videos: number;
    articles: number;
    published: number;
  };
}

interface PipelineStatsHeaderProps {
  stats: PipelineStats;
  onRefresh: () => void;
}

const PipelineStatsHeader: React.FC<PipelineStatsHeaderProps> = ({ stats, onRefresh }) => {
  return (
    <div className="space-y-4">
      {/* Main Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-300">Total Items</p>
                <p className="text-3xl font-bold text-white">{stats.total}</p>
              </div>
              <Activity className="w-8 h-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-300">🎬 Processing</p>
                <p className="text-3xl font-bold text-orange-400">{stats.processing}</p>
              </div>
              <div className="w-8 h-8 rounded-full bg-orange-400/20 flex items-center justify-center">
                <RefreshCw className="w-4 h-4 text-orange-400 animate-spin" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-300">✅ Published</p>
                <p className="text-3xl font-bold text-green-400">{stats.published}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-300">⚠️ Failed</p>
                <p className="text-3xl font-bold text-red-400">{stats.failed}</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-red-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 24h Activity Summary */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-400" />
                <span className="text-white font-semibold">Last 24h Activity:</span>
              </div>
              <div className="flex items-center gap-4 text-sm">
                <span className="text-gray-300">
                  <span className="text-blue-400 font-semibold">+{stats.last24h.videos}</span> videos processed
                </span>
                <span className="text-gray-300">
                  <span className="text-green-400 font-semibold">{stats.last24h.articles}</span> articles generated
                </span>
                <span className="text-gray-300">
                  <span className="text-purple-400 font-semibold">{stats.last24h.published}</span> published
                </span>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={onRefresh}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PipelineStatsHeader;