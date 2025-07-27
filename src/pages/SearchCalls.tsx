import React from 'react';
import { SearchFilters } from '@/components/search/SearchFilters';
import { SearchResults } from '@/components/search/SearchResults';
import { useSearch } from '@/hooks/useSearch';

export const SearchCalls: React.FC = () => {
  const {
    filters,
    results,
    loading,
    sortBy,
    viewMode,
    savedSearches,
    handleFiltersChange,
    handlePageChange,
    handleSortChange,
    setViewMode,
    saveSearch,
    loadSearch
  } = useSearch();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">חיפוש שיחות</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Filters Sidebar */}
        <div className="lg:col-span-1">
          <SearchFilters
            filters={filters}
            onFiltersChange={handleFiltersChange}
            onSaveSearch={saveSearch}
            savedSearches={savedSearches}
            onLoadSearch={loadSearch}
            className="sticky top-6"
          />
        </div>

        {/* Results */}
        <div className="lg:col-span-3">
          <SearchResults
            calls={results.calls}
            loading={loading}
            searchTerm={filters.searchTerm}
            totalResults={results.totalResults}
            currentPage={results.currentPage}
            totalPages={results.totalPages}
            onPageChange={handlePageChange}
            onSortChange={handleSortChange}
            onViewModeChange={setViewMode}
            viewMode={viewMode}
            sortBy={sortBy}
          />
        </div>
      </div>
    </div>
  );
};