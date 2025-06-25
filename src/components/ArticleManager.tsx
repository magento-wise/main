
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import ArticleList from './articles/ArticleList';
import ArticleFilters from './articles/ArticleFilters';
import AutomaticBannerControls from './articles/AutomaticBannerControls';
import ArticleGenerationTrigger from './articles/ArticleGenerationTrigger';
import ArticleGenerationStatus from './articles/ArticleGenerationStatus';

interface ArticleManagerProps {
  customerId: string;
  publishingMode: string;
}

const ArticleManager = ({ customerId, publishingMode }: ArticleManagerProps) => {
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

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

      {/* Banner Controls */}
      <AutomaticBannerControls />

      {/* Article Filters */}
      <ArticleFilters customerId={customerId} onRefresh={handleRefresh} />

      {/* Article List */}
      <ArticleList customerId={customerId} publishingMode={publishingMode} />
    </div>
  );
};

export default ArticleManager;
