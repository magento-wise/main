
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import ArticleList from './articles/ArticleList';
import { ArticleFilters } from './articles/ArticleFilters';
import AutomaticBannerControls from './articles/AutomaticBannerControls';
import ArticleGenerationTrigger from './articles/ArticleGenerationTrigger';
import ArticleGenerationStatus from './articles/ArticleGenerationStatus';
import SchedulingPreferences from './articles/SchedulingPreferences';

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
  );
};

export default ArticleManager;
