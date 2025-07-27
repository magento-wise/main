import { useState, useEffect, useCallback } from 'react';
import { SearchFilters } from '@/components/search/SearchFilters';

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

interface SearchResult {
  calls: Call[];
  totalResults: number;
  totalPages: number;
  currentPage: number;
}

interface SavedSearch {
  name: string;
  filters: SearchFilters;
  createdAt: Date;
}

export const useSearch = () => {
  const [filters, setFilters] = useState<SearchFilters>({
    searchTerm: '',
    dateRange: {},
    scoreRange: [0, 10],
    status: [],
    techniques: [],
    callDirection: 'all',
    duration: {}
  });

  const [results, setResults] = useState<SearchResult>({
    calls: [],
    totalResults: 0,
    totalPages: 0,
    currentPage: 1
  });

  const [loading, setLoading] = useState(false);
  const [sortBy, setSortBy] = useState('created_at_desc');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);

  // Mock data for demonstration
  const mockCalls: Call[] = [
    {
      id: '1',
      customerInfo: {
        caller_number: '+972-50-123-4567',
        callee_number: '+972-50-987-6543',
        call_direction: 'outbound'
      },
      duration_seconds: 1245,
      created_at: new Date().toISOString(),
      status: 'completed',
      sales_person_id: '1',
      sales_person_name: 'יוסי כהן',
      analysis: {
        overall_score: 8.5,
        customer_sentiment: {
          overall_sentiment: 'positive'
        }
      },
      transcription: {
        text: 'שלום, אני מתקשר מחברת XYZ. אני רוצה לספר לך על המוצר החדש שלנו...'
      }
    },
    {
      id: '2',
      customerInfo: {
        caller_number: '+972-50-555-1234',
        callee_number: '+972-50-777-8888',
        call_direction: 'inbound'
      },
      duration_seconds: 890,
      created_at: new Date(Date.now() - 86400000).toISOString(),
      status: 'completed',
      sales_person_id: '2',
      sales_person_name: 'שרה לוי',
      analysis: {
        overall_score: 6.2,
        customer_sentiment: {
          overall_sentiment: 'neutral'
        }
      },
      transcription: {
        text: 'היי, אני מעוניין לשמוע על השירותים שלכם...'
      }
    },
    {
      id: '3',
      customerInfo: {
        caller_number: '+972-50-999-0000',
        callee_number: '+972-50-111-2222',
        call_direction: 'outbound'
      },
      duration_seconds: 2100,
      created_at: new Date(Date.now() - 172800000).toISOString(),
      status: 'processing',
      sales_person_id: '3',
      sales_person_name: 'דוד רוזן'
    }
  ];

  const searchCalls = useCallback(async (
    searchFilters: SearchFilters,
    page: number = 1,
    sort: string = 'created_at_desc'
  ) => {
    setLoading(true);
    
    try {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      let filteredCalls = [...mockCalls];
      
      // Apply search term filter
      if (searchFilters.searchTerm) {
        const term = searchFilters.searchTerm.toLowerCase();
        filteredCalls = filteredCalls.filter(call => 
          call.customerInfo.caller_number.includes(term) ||
          call.customerInfo.callee_number.includes(term) ||
          call.sales_person_name?.toLowerCase().includes(term) ||
          call.transcription?.text.toLowerCase().includes(term)
        );
        
        // Add highlighted text for search results
        filteredCalls = filteredCalls.map(call => ({
          ...call,
          highlighted_text: call.transcription?.text.substring(0, 150) + '...'
        }));
      }
      
      // Apply date range filter
      if (searchFilters.dateRange.from || searchFilters.dateRange.to) {
        filteredCalls = filteredCalls.filter(call => {
          const callDate = new Date(call.created_at);
          const fromDate = searchFilters.dateRange.from;
          const toDate = searchFilters.dateRange.to;
          
          if (fromDate && callDate < fromDate) return false;
          if (toDate && callDate > toDate) return false;
          return true;
        });
      }
      
      // Apply sales person filter
      if (searchFilters.salesPerson) {
        filteredCalls = filteredCalls.filter(call => 
          call.sales_person_name === searchFilters.salesPerson
        );
      }
      
      // Apply score range filter
      if (searchFilters.scoreRange[0] > 0 || searchFilters.scoreRange[1] < 10) {
        filteredCalls = filteredCalls.filter(call => {
          const score = call.analysis?.overall_score || 0;
          return score >= searchFilters.scoreRange[0] && score <= searchFilters.scoreRange[1];
        });
      }
      
      // Apply status filter
      if (searchFilters.status.length > 0) {
        filteredCalls = filteredCalls.filter(call => 
          searchFilters.status.includes(call.status)
        );
      }
      
      // Apply call direction filter
      if (searchFilters.callDirection && searchFilters.callDirection !== 'all') {
        filteredCalls = filteredCalls.filter(call => 
          call.customerInfo.call_direction === searchFilters.callDirection
        );
      }
      
      // Apply duration filter
      if (searchFilters.duration.min || searchFilters.duration.max) {
        filteredCalls = filteredCalls.filter(call => {
          const durationMinutes = call.duration_seconds / 60;
          if (searchFilters.duration.min && durationMinutes < searchFilters.duration.min) return false;
          if (searchFilters.duration.max && durationMinutes > searchFilters.duration.max) return false;
          return true;
        });
      }
      
      // Apply sorting
      filteredCalls.sort((a, b) => {
        switch (sort) {
          case 'created_at_desc':
            return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
          case 'created_at_asc':
            return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          case 'score_desc':
            return (b.analysis?.overall_score || 0) - (a.analysis?.overall_score || 0);
          case 'score_asc':
            return (a.analysis?.overall_score || 0) - (b.analysis?.overall_score || 0);
          case 'duration_desc':
            return b.duration_seconds - a.duration_seconds;
          case 'duration_asc':
            return a.duration_seconds - b.duration_seconds;
          default:
            return 0;
        }
      });
      
      // Pagination
      const pageSize = 10;
      const totalResults = filteredCalls.length;
      const totalPages = Math.ceil(totalResults / pageSize);
      const startIndex = (page - 1) * pageSize;
      const paginatedCalls = filteredCalls.slice(startIndex, startIndex + pageSize);
      
      setResults({
        calls: paginatedCalls,
        totalResults,
        totalPages,
        currentPage: page
      });
      
    } catch (error) {
      console.error('Search error:', error);
      setResults({
        calls: [],
        totalResults: 0,
        totalPages: 0,
        currentPage: 1
      });
    } finally {
      setLoading(false);
    }
  }, []);

  // Auto-search when filters change
  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      searchCalls(filters, 1, sortBy);
    }, 500);

    return () => clearTimeout(debounceTimer);
  }, [filters, sortBy, searchCalls]);

  const handleFiltersChange = (newFilters: SearchFilters) => {
    setFilters(newFilters);
  };

  const handlePageChange = (page: number) => {
    searchCalls(filters, page, sortBy);
  };

  const handleSortChange = (sort: string) => {
    setSortBy(sort);
    searchCalls(filters, 1, sort);
  };

  const saveSearch = (name: string, searchFilters: SearchFilters) => {
    const newSavedSearch: SavedSearch = {
      name,
      filters: searchFilters,
      createdAt: new Date()
    };
    
    setSavedSearches(prev => [...prev, newSavedSearch]);
    
    // In a real app, this would save to localStorage or backend
    localStorage.setItem('savedSearches', JSON.stringify([...savedSearches, newSavedSearch]));
  };

  const loadSearch = (searchFilters: SearchFilters) => {
    setFilters(searchFilters);
  };

  // Load saved searches on mount
  useEffect(() => {
    const saved = localStorage.getItem('savedSearches');
    if (saved) {
      try {
        const parsedSaved = JSON.parse(saved);
        setSavedSearches(parsedSaved);
      } catch (error) {
        console.error('Error loading saved searches:', error);
      }
    }
  }, []);

  return {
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
  };
};