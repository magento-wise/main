
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import ArticleList from './articles/ArticleList';
import { ArticleFilters } from './articles/ArticleFilters';
import AutomaticBannerControls from './articles/AutomaticBannerControls';
import ArticleGenerationTrigger from './articles/ArticleGenerationTrigger';
import ArticleGenerationStatus from './articles/ArticleGenerationStatus';
import SchedulingPreferences from './articles/SchedulingPreferences';
import ArticlePreviewManager from './articles/ArticlePreviewManager';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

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
      <Tabs defaultValue="generate-preview" className="w-full">
        <TabsList className="grid w-full grid-cols-3 bg-white/10">
          <TabsTrigger value="generate-preview" className="text-white data-[state=active]:bg-blue-600 data-[state=active]:text-white">
            Generate Articles Preview
          </TabsTrigger>
          <TabsTrigger value="review-suggestion" className="text-white data-[state=active]:bg-blue-600 data-[state=active]:text-white">
            Review Suggestion
          </TabsTrigger>
          <TabsTrigger value="generate-full" className="text-white data-[state=active]:bg-blue-600 data-[state=active]:text-white">
            Generate Full Article
          </TabsTrigger>
        </TabsList>

        <TabsContent value="generate-preview" className="mt-6">
          <ArticlePreviewManager customerId={customerId} />
        </TabsContent>

        <TabsContent value="review-suggestion" className="mt-6">
          <div className="space-y-6">
            {/* Scheduling Preferences */}
            <SchedulingPreferences customerId={customerId} />

            {/* Banner Controls */}
            <AutomaticBannerControls />
          </div>
        </TabsContent>

        <TabsContent value="generate-full" className="mt-6">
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
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ArticleManager;
