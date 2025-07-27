import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { CallCard } from '@/components/calls/CallCard';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Search,
  SortAsc,
  SortDesc,
  Grid,
  List,
  Download,
  Share2
} from 'lucide-react';

interface Call {
  id: string;
  customerInfo: {
    caller_number: string;
    callee_number: string;
    call_direction: 'inbound' | 'outbound';
  };
  duration_seconds: number;
  created_at: string;
  status: 'uploaded' | 'processing' | 'transcribed' | 'audio_analyzed' | 'analyzed' | 'completed' | 'failed';
  sales_person_id: string;
  sales_person_name?: string;
  analysis?: {
    overall_score: number;
    customer_sentiment: {
      overall_sentiment: 'positive' | 'neutral' | 'negative';
    };
  };
  transcription?: {
    text: string;
  };
  highlighted_text?: string;
}

interface SearchResultsProps {
  calls: Call[];
  loading: boolean;
  searchTerm: string;
  totalResults: number;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onSortChange: (sort: string) => void;
  onViewModeChange: (mode: 'grid' | 'list') => void;
  viewMode: 'grid' | 'list';
  sortBy: string;
  className?: string;
}

const sortOptions = [
  { value: 'created_at_desc', label: 'תאריך (חדש לישן)' },
  { value: 'created_at_asc', label: 'תאריך (ישן לחדש)' },
  { value: 'score_desc', label: 'ציון (גבוה לנמוך)' },
  { value: 'score_asc', label: 'ציון (נמוך לגבוה)' },
  { value: 'duration_desc', label: 'משך (ארוך לקצר)' },
  { value: 'duration_asc', label: 'משך (קצר לארוך)' },
  { value: 'relevance', label: 'רלוונטיות' }
];

export const SearchResults: React.FC<SearchResultsProps> = ({
  calls,
  loading,
  searchTerm,
  totalResults,
  currentPage,
  totalPages,
  onPageChange,
  onSortChange,
  onViewModeChange,
  viewMode,
  sortBy,
  className = ''
}) => {
  const highlightText = (text: string, searchTerm: string) => {
    if (!searchTerm || !text) return text;
    
    const regex = new RegExp(`(${searchTerm})`, 'gi');
    const parts = text.split(regex);
    
    return parts.map((part, index) => 
      regex.test(part) ? (
        <mark key={index} className="bg-yellow-200 px-1 rounded font-medium">
          {part}
        </mark>
      ) : part
    );
  };

  const renderPagination = () => {
    if (totalPages <= 1) return null;

    const pages = [];
    const maxVisiblePages = 5;
    
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <Button
          key={i}
          variant={i === currentPage ? 'default' : 'outline'}
          size="sm"
          onClick={() => onPageChange(i)}
        >
          {i}
        </Button>
      );
    }

    return (
      <div className="flex items-center justify-center space-x-2 rtl:space-x-reverse mt-6">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
        >
          הקודם
        </Button>
        {startPage > 1 && (
          <>
            <Button variant="outline" size="sm" onClick={() => onPageChange(1)}>
              1
            </Button>
            {startPage > 2 && <span className="px-2">...</span>}
          </>
        )}
        {pages}
        {endPage < totalPages && (
          <>
            {endPage < totalPages - 1 && <span className="px-2">...</span>}
            <Button variant="outline" size="sm" onClick={() => onPageChange(totalPages)}>
              {totalPages}
            </Button>
          </>
        )}
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
        >
          הבא
        </Button>
      </div>
    );
  };

  if (loading) {
    return (
      <Card className={className}>
        <CardContent className="p-8">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mr-3"></div>
            <span>מחפש שיחות...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Results Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4 rtl:space-x-reverse">
              <CardTitle className="flex items-center space-x-2 rtl:space-x-reverse">
                <Search className="h-5 w-5" />
                <span>תוצאות חיפוש</span>
              </CardTitle>
              <Badge variant="secondary">
                {totalResults} תוצאות
              </Badge>
              {searchTerm && (
                <span className="text-sm text-gray-600">
                  עבור "{searchTerm}"
                </span>
              )}
            </div>
            
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <Select value={sortBy} onValueChange={onSortChange}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {sortOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <div className="flex border rounded-md">
                <Button
                  variant={viewMode === 'grid' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => onViewModeChange('grid')}
                  className="rounded-r-none"
                >
                  <Grid className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => onViewModeChange('list')}
                  className="rounded-l-none"
                >
                  <List className="h-4 w-4" />
                </Button>
              </div>
              
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-1" />
                ייצא
              </Button>
              
              <Button variant="outline" size="sm">
                <Share2 className="h-4 w-4 mr-1" />
                שתף
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Results */}
      {calls.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Search className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              לא נמצאו תוצאות
            </h3>
            <p className="text-gray-600 mb-4">
              נסה לשנות את קריטריוני החיפוש או להסיר חלק מהפילטרים
            </p>
            <Button variant="outline">
              נקה פילטרים
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className={
            viewMode === 'grid' 
              ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
              : 'space-y-4'
          }>
            {calls.map(call => (
              <div key={call.id} className="relative">
                <CallCard
                  call={call}
                  salesPersonName={call.sales_person_name}
                  className={viewMode === 'list' ? 'hover:bg-gray-50' : ''}
                />
                
                {/* Highlighted Text Preview */}
                {call.highlighted_text && searchTerm && (
                  <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <div className="text-xs text-gray-600 mb-1">קטע רלוונטי:</div>
                    <div className="text-sm">
                      {highlightText(call.highlighted_text, searchTerm)}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
          
          {renderPagination()}
        </>
      )}
    </div>
  );
};