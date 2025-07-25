import { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Article } from '@/types/article';
import { cn } from '@/lib/utils';

interface ArticleSearchDropdownProps {
  customerId: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onSelectArticle?: (article: Article) => void;
  className?: string;
}

export const ArticleSearchDropdown = ({
  customerId,
  searchValue,
  onSearchChange,
  onSelectArticle,
  className
}: ArticleSearchDropdownProps) => {
  const [searchResults, setSearchResults] = useState<Article[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  // Search articles when searchValue changes
  useEffect(() => {
    const searchArticles = async () => {
      if (!searchValue.trim() || searchValue.length < 2) {
        setSearchResults([]);
        setShowDropdown(false);
        return;
      }

      setIsSearching(true);
      setShowDropdown(true);

      try {
        const { data, error } = await supabase
          .from('articles_with_video_info')
          .select('*')
          .eq('customer_id', customerId)
          .or(
            `title.ilike.%${searchValue}%,` +
            `content.ilike.%${searchValue}%,` +
            `video_title.ilike.%${searchValue}%,` +
            `preview_summary.ilike.%${searchValue}%,` +
            `strategic_value.ilike.%${searchValue}%`
          )
          .order('created_at', { ascending: false })
          .limit(10);

        if (error) throw error;

        const typedResults: Article[] = (data || []).map(article => ({
          ...article,
          status: article.status as Article['status'],
          analytics_data: article.analytics_data && typeof article.analytics_data === 'object' 
            ? article.analytics_data as { strategy_settings_used?: any; generation_metadata?: any; }
            : undefined
        }));

        setSearchResults(typedResults);
      } catch (error) {
        console.error('Search error:', error);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    };

    const debounceTimer = setTimeout(searchArticles, 300);
    return () => clearTimeout(debounceTimer);
  }, [searchValue, customerId]);

  const handleSelectArticle = (article: Article) => {
    onSelectArticle?.(article);
    setShowDropdown(false);
    onSearchChange(''); // Clear search after selection
  };

  const clearSearch = () => {
    onSearchChange('');
    setShowDropdown(false);
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-500/20 text-green-400';
      case 'rejected': return 'bg-red-500/20 text-red-400';
      case 'published': return 'bg-blue-500/20 text-blue-400';
      case 'draft': return 'bg-gray-500/20 text-gray-400';
      default: return 'bg-purple-500/20 text-purple-400';
    }
  };

  return (
    <div className={cn("relative", className)}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
        <input
          type="text"
          placeholder="Search articles by title, content, or video..."
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          onFocus={() => searchValue.length >= 2 && setShowDropdown(true)}
          className="w-full pl-10 pr-10 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
        />
        {searchValue && (
          <button
            onClick={clearSearch}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {showDropdown && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-gray-900 border border-white/10 rounded-lg shadow-xl z-50 max-h-96 overflow-y-auto">
          {isSearching ? (
            <div className="p-4 text-center text-gray-400">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-500 mx-auto mb-2"></div>
              Searching...
            </div>
          ) : searchResults.length > 0 ? (
            <div className="py-2">
              <div className="px-3 py-2 text-xs text-gray-500 border-b border-white/10">
                {searchResults.length} result{searchResults.length !== 1 ? 's' : ''} found
              </div>
              {searchResults.map((article) => (
                <button
                  key={article.id}
                  onClick={() => handleSelectArticle(article)}
                  className="w-full px-3 py-3 text-left hover:bg-white/5 border-b border-white/5 last:border-b-0 focus:outline-none focus:bg-white/5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-white truncate">
                        {article.title}
                      </div>
                      {article.video_title && (
                        <div className="text-sm text-gray-400 truncate mt-1">
                          Video: {article.video_title}
                        </div>
                      )}
                      <div className="flex items-center gap-2 mt-2">
                        <span className={cn("px-2 py-1 rounded text-xs", getStatusBadgeColor(article.status || 'draft'))}>
                          {article.status || 'draft'}
                        </span>
                        {article.workflow_stage && (
                          <span className="px-2 py-1 rounded text-xs bg-blue-500/20 text-blue-400">
                            {article.workflow_stage.replace(/_/g, ' ')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : searchValue.length >= 2 ? (
            <div className="p-4 text-center text-gray-400">
              No articles found matching "{searchValue}"
            </div>
          ) : (
            <div className="p-4 text-center text-gray-400">
              Type at least 2 characters to search
            </div>
          )}
        </div>
      )}
    </div>
  );
};