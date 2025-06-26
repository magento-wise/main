
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import ArticleList from './articles/ArticleList';
import { ArticleFilters } from './articles/ArticleFilters';
import AutomaticBannerControls from './articles/AutomaticBannerControls';
import ArticleGenerationTrigger from './articles/ArticleGenerationTrigger';
import ArticleGenerationStatus from './articles/ArticleGenerationStatus';
import SchedulingPreferences from './articles/SchedulingPreferences';
import ArticlePreviewManager from './articles/ArticlePreviewManager';

interface ArticleManagerProps {
  customerId: string;
  publishingMode: string;
}

const ArticleManager = ({ customerId, publishingMode }: ArticleManagerProps) => {
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [searchValue, setSearchValue] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [channelFilter, setChannelFilter] = useState('all');
  const [dateRangeFilter, setDateRangeFilter] = useState('all');
  const [channels, setChannels] = useState<string[]>([]);
  const [totalArticles, setTotalArticles] = useState(0);
  const [filteredCount, setFilteredCount] = useState(0);
  const [activeTab, setActiveTab] = useState('previews');

  const handleRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  // Load channels for filter dropdown
  useEffect(() => {
    const loadChannels = async () => {
      const { data, error } = await supabase
        .from('youtube_channels')
        .select('channel_name')
        .eq('customer_id', customerId);
      
      if (error) {
        console.error('Error loading channels:', error);
      } else {
        const channelNames = data.map(ch => ch.channel_name);
        setChannels(channelNames);
      }
    };
    
    if (customerId) {
      loadChannels();
    }
  }, [customerId]);

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex items-center justify-center">
        <div className="bg-white/10 p-1 rounded-lg">
          <button
            onClick={() => setActiveTab('previews')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'previews'
                ? 'bg-blue-600 text-white'
                : 'text-gray-300 hover:text-white hover:bg-white/10'
            }`}
          >
            Article Previews
          </button>
          <button
            onClick={() => setActiveTab('articles')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'articles'
                ? 'bg-blue-600 text-white'
                : 'text-gray-300 hover:text-white hover:bg-white/10'
            }`}
          >
            Generated Articles
          </button>
        </div>
      </div>

      {activeTab === 'previews' ? (
        <ArticlePreviewManager customerId={customerId} />
      ) : (
        <div className="space-y-6">
          {/* Article Generation Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ArticleGenerationTrigger 
              customerId={customerId} 
              onArticlesGenerated={handleRefresh}
            />
            <ArticleGenerationStatus 
              customerId={customerId} 
              refreshTrigger={refreshTrigger}
            />
          </div>

          {/* Scheduling Preferences */}
          <SchedulingPreferences customerId={customerId} />

          {/* Banner Controls */}
          <AutomaticBannerControls />

          {/* Article Filters */}
          <ArticleFilters 
            onSearchChange={setSearchValue}
            onStatusFilter={setStatusFilter}
            onChannelFilter={setChannelFilter}
            onDateRangeFilter={setDateRangeFilter}
            searchValue={searchValue}
            statusFilter={statusFilter}
            channelFilter={channelFilter}
            dateRangeFilter={dateRangeFilter}
            channels={channels}
            totalArticles={totalArticles}
            filteredCount={filteredCount}
          />

          {/* Article List */}
          <ArticleList 
            customerId={customerId} 
            publishingMode={publishingMode}
            searchValue={searchValue}
            statusFilter={statusFilter}
            channelFilter={channelFilter}
            dateRangeFilter={dateRangeFilter}
            refreshTrigger={refreshTrigger}
            onTotalCountChange={setTotalArticles}
            onFilteredCountChange={setFilteredCount}
          />
        </div>
      )}
    </div>
  );
};

export default ArticleManager;
