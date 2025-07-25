
import { useState } from 'react';
import { Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArticleSearchDropdown } from './ArticleSearchDropdown';
import { Article } from '@/types/article';

interface ArticleFiltersProps {
  customerId: string;
  onSearchChange: (search: string) => void;
  onStatusFilter: (status: string) => void;
  onChannelFilter: (channel: string) => void;
  onDateRangeFilter: (range: string) => void;
  onSelectArticle?: (article: Article) => void;
  searchValue: string;
  statusFilter: string;
  channelFilter: string;
  dateRangeFilter: string;
  channels: string[];
  totalArticles: number;
  filteredCount: number;
}

export const ArticleFilters = ({
  customerId,
  onSearchChange,
  onStatusFilter,
  onChannelFilter,
  onDateRangeFilter,
  onSelectArticle,
  searchValue,
  statusFilter,
  channelFilter,
  dateRangeFilter,
  channels,
  totalArticles,
  filteredCount
}: ArticleFiltersProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const clearFilters = () => {
    onSearchChange('');
    onStatusFilter('all');
    onChannelFilter('all');
    onDateRangeFilter('all');
  };

  const hasActiveFilters = statusFilter !== 'all' || channelFilter !== 'all' || dateRangeFilter !== 'all';

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10 mb-6">
      <CardContent className="p-4">
        <div className="flex flex-col space-y-4">
          {/* Search dropdown and main controls */}
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="flex-1 max-w-md">
              <ArticleSearchDropdown
                customerId={customerId}
                searchValue={searchValue}
                onSearchChange={onSearchChange}
                onSelectArticle={onSelectArticle}
              />
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsExpanded(!isExpanded)}
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                <Filter className="w-4 h-4 mr-2" />
                Filters
              </Button>
              
              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="text-gray-300 hover:text-white"
                >
                  Clear All
                </Button>
              )}
            </div>
          </div>

          {/* Results summary */}
          <div className="flex items-center gap-2 text-sm text-gray-300">
            <span>Showing {totalArticles} articles total</span>
            {hasActiveFilters && (
              <Badge variant="secondary" className="bg-purple-500/20 text-purple-300">
                Filters Applied
              </Badge>
            )}
            {searchValue && (
              <Badge variant="secondary" className="bg-blue-500/20 text-blue-300">
                Search: "{searchValue}"
              </Badge>
            )}
          </div>

          {/* Expanded filters */}
          {isExpanded && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/10">
              <div>
                <label className="text-sm text-gray-300 mb-2 block">Status</label>
                <Select value={statusFilter} onValueChange={onStatusFilter}>
                  <SelectTrigger className="bg-white/10 border-white/20 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-white/10">
                    <SelectItem value="all">All Statuses</SelectItem>
                    
                    {/* Workflow Stages */}
                    <SelectItem value="processing">🔄 Processing (New Suggestions)</SelectItem>
                    <SelectItem value="queued_for_generation">⚡ Queued for Generation</SelectItem>
                    <SelectItem value="awaiting_final_approval">📄 Awaiting Final Approval</SelectItem>
                    <SelectItem value="publishing_queue">📅 Publishing Queue</SelectItem>
                    <SelectItem value="published">✅ Published</SelectItem>
                    
                    {/* Legacy Status Values */}
                    <SelectItem value="pending">🟡 Pending</SelectItem>
                    <SelectItem value="approved">🟢 Approved</SelectItem>
                    <SelectItem value="rejected">🔴 Rejected</SelectItem>
                    <SelectItem value="generating_banner">🎨 Generating Banner</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm text-gray-300 mb-2 block">Channel</label>
                <Select value={channelFilter} onValueChange={onChannelFilter}>
                  <SelectTrigger className="bg-white/10 border-white/20 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-white/10">
                    <SelectItem value="all">All Channels</SelectItem>
                    {channels.map((channel) => (
                      <SelectItem key={channel} value={channel}>
                        {channel}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm text-gray-300 mb-2 block">Date Range</label>
                <Select value={dateRangeFilter} onValueChange={onDateRangeFilter}>
                  <SelectTrigger className="bg-white/10 border-white/20 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-white/10">
                    <SelectItem value="all">All Time</SelectItem>
                    <SelectItem value="today">Today</SelectItem>
                    <SelectItem value="week">This Week</SelectItem>
                    <SelectItem value="month">This Month</SelectItem>
                    <SelectItem value="quarter">This Quarter</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
