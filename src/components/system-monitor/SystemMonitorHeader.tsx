
import { Button } from '@/components/ui/button';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { RefreshCw, Youtube, FileText } from 'lucide-react';

interface SystemMonitorHeaderProps {
  isRefreshing: boolean;
  isTriggering: { youtube: boolean; articles: boolean };
  onRefreshAll: () => void;
  onTriggerYouTube: () => void;
  onTriggerArticles: () => void;
}

export const SystemMonitorHeader = ({
  isRefreshing,
  isTriggering,
  onRefreshAll,
  onTriggerYouTube,
  onTriggerArticles
}: SystemMonitorHeaderProps) => {
  return (
    <header className="h-16 border-b border-white/10 bg-slate-900/50 backdrop-blur-md flex items-center justify-between px-6">
      <div className="flex items-center gap-4">
        <SidebarTrigger className="text-white hover:bg-white/10" />
        <div>
          <h1 className="text-2xl font-bold text-white">System Monitor</h1>
          <p className="text-sm text-gray-300">Monitor YouTube processing and article generation</p>
        </div>
      </div>
      <div className="flex space-x-3">
        <Button
          onClick={onTriggerYouTube}
          disabled={isTriggering.youtube}
          className="bg-red-600 hover:bg-red-700 disabled:opacity-50"
        >
          {isTriggering.youtube ? (
            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Youtube className="w-4 h-4 mr-2" />
          )}
          {isTriggering.youtube ? 'Triggering...' : 'Trigger YouTube Monitor'}
        </Button>
        <Button
          onClick={onTriggerArticles}
          disabled={isTriggering.articles}
          className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50"
        >
          {isTriggering.articles ? (
            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <FileText className="w-4 h-4 mr-2" />
          )}
          {isTriggering.articles ? 'Generating...' : 'Generate Articles'}
        </Button>
        <Button
          onClick={onRefreshAll}
          disabled={isRefreshing}
          variant="outline"
          className="border-white/20 text-white hover:bg-white/10"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>
    </header>
  );
};
