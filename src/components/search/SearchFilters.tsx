import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Slider } from '@/components/ui/slider';
import {
  Search,
  Filter,
  Calendar as CalendarIcon,
  User,
  Star,
  Clock,
  X,
  Save,
  BookmarkPlus
} from 'lucide-react';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';

export interface SearchFilters {
  searchTerm: string;
  dateRange: {
    from?: Date;
    to?: Date;
  };
  salesPerson?: string;
  scoreRange: [number, number];
  status: string[];
  techniques: string[];
  callDirection?: 'inbound' | 'outbound' | 'all';
  duration: {
    min?: number;
    max?: number;
  };
}

interface SearchFiltersProps {
  filters: SearchFilters;
  onFiltersChange: (filters: SearchFilters) => void;
  onSaveSearch?: (name: string, filters: SearchFilters) => void;
  savedSearches?: Array<{ name: string; filters: SearchFilters }>;
  onLoadSearch?: (filters: SearchFilters) => void;
  className?: string;
}

const statusOptions = [
  { value: 'uploaded', label: 'הועלה' },
  { value: 'processing', label: 'בעיבוד' },
  { value: 'transcribed', label: 'תומלל' },
  { value: 'audio_analyzed', label: 'נותח אודיו' },
  { value: 'analyzed', label: 'נותח' },
  { value: 'completed', label: 'הושלם' },
  { value: 'failed', label: 'נכשל' }
];

const techniqueOptions = [
  'SPIN Selling',
  'Challenger Sale',
  'Sandler Method',
  'CLOSER Framework',
  'Straight Line System',
  'MEDDIC',
  'Value Selling',
  'Solution Selling',
  'Consultative Selling',
  'Social Proof',
  'Scarcity',
  'Authority',
  'Reciprocity',
  'Commitment',
  'Liking'
];

const salesPersonOptions = [
  'יוסי כהן',
  'שרה לוי',
  'דוד רוזן',
  'מיכל אברהם',
  'אלי שמואל'
];

export const SearchFilters: React.FC<SearchFiltersProps> = ({
  filters,
  onFiltersChange,
  onSaveSearch,
  savedSearches = [],
  onLoadSearch,
  className = ''
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [saveSearchName, setSaveSearchName] = useState('');
  const [showSaveDialog, setShowSaveDialog] = useState(false);

  const updateFilters = (updates: Partial<SearchFilters>) => {
    onFiltersChange({ ...filters, ...updates });
  };

  const clearFilters = () => {
    onFiltersChange({
      searchTerm: '',
      dateRange: {},
      scoreRange: [0, 10],
      status: [],
      techniques: [],
      callDirection: 'all',
      duration: {}
    });
  };

  const toggleStatus = (status: string) => {
    const newStatus = filters.status.includes(status)
      ? filters.status.filter(s => s !== status)
      : [...filters.status, status];
    updateFilters({ status: newStatus });
  };

  const toggleTechnique = (technique: string) => {
    const newTechniques = filters.techniques.includes(technique)
      ? filters.techniques.filter(t => t !== technique)
      : [...filters.techniques, technique];
    updateFilters({ techniques: newTechniques });
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (filters.searchTerm) count++;
    if (filters.dateRange.from || filters.dateRange.to) count++;
    if (filters.salesPerson) count++;
    if (filters.scoreRange[0] > 0 || filters.scoreRange[1] < 10) count++;
    if (filters.status.length > 0) count++;
    if (filters.techniques.length > 0) count++;
    if (filters.callDirection && filters.callDirection !== 'all') count++;
    if (filters.duration.min || filters.duration.max) count++;
    return count;
  };

  const handleSaveSearch = () => {
    if (saveSearchName.trim() && onSaveSearch) {
      onSaveSearch(saveSearchName.trim(), filters);
      setSaveSearchName('');
      setShowSaveDialog(false);
    }
  };

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center space-x-2 rtl:space-x-reverse">
            <Search className="h-5 w-5" />
            <span>חיפוש וסינון</span>
            {getActiveFiltersCount() > 0 && (
              <Badge variant="secondary" className="ml-2">
                {getActiveFiltersCount()}
              </Badge>
            )}
          </CardTitle>
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            {savedSearches.length > 0 && (
              <Select onValueChange={(value) => {
                const saved = savedSearches.find(s => s.name === value);
                if (saved && onLoadSearch) {
                  onLoadSearch(saved.filters);
                }
              }}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="חיפושים שמורים" />
                </SelectTrigger>
                <SelectContent>
                  {savedSearches.map((saved, index) => (
                    <SelectItem key={index} value={saved.name}>
                      {saved.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
            >
              <Filter className="h-4 w-4 mr-1" />
              {isExpanded ? 'פחות' : 'יותר'}
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Basic Search */}
        <div className="relative">
          <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="חיפוש לפי מילות מפתח, מספר טלפון או תוכן שיחה..."
            value={filters.searchTerm}
            onChange={(e) => updateFilters({ searchTerm: e.target.value })}
            className="pr-10"
          />
        </div>

        {/* Quick Filters */}
        <div className="flex flex-wrap gap-2">
          <Select
            value={filters.callDirection || 'all'}
            onValueChange={(value) => updateFilters({ 
              callDirection: value as 'inbound' | 'outbound' | 'all' 
            })}
          >
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">כל השיחות</SelectItem>
              <SelectItem value="inbound">נכנסות</SelectItem>
              <SelectItem value="outbound">יוצאות</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filters.salesPerson || ''}
            onValueChange={(value) => updateFilters({ 
              salesPerson: value || undefined 
            })}
          >
            <SelectTrigger className="w-40">
              <SelectValue placeholder="איש מכירות" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">כל אנשי המכירות</SelectItem>
              {salesPersonOptions.map(person => (
                <SelectItem key={person} value={person}>
                  {person}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="justify-start">
                <CalendarIcon className="mr-2 h-4 w-4" />
                {filters.dateRange.from ? (
                  filters.dateRange.to ? (
                    <>
                      {format(filters.dateRange.from, 'dd/MM', { locale: he })} -{' '}
                      {format(filters.dateRange.to, 'dd/MM', { locale: he })}
                    </>
                  ) : (
                    format(filters.dateRange.from, 'dd/MM/yyyy', { locale: he })
                  )
                ) : (
                  'בחר תאריך'
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="range"
                selected={{
                  from: filters.dateRange.from,
                  to: filters.dateRange.to
                }}
                onSelect={(range) => updateFilters({ 
                  dateRange: { from: range?.from, to: range?.to } 
                })}
                numberOfMonths={2}
              />
            </PopoverContent>
          </Popover>
        </div>

        {/* Expanded Filters */}
        {isExpanded && (
          <div className="space-y-4 pt-4 border-t">
            {/* Score Range */}
            <div className="space-y-2">
              <label className="text-sm font-medium">טווח ציונים: {filters.scoreRange[0]} - {filters.scoreRange[1]}</label>
              <Slider
                value={filters.scoreRange}
                onValueChange={(value) => updateFilters({ scoreRange: value as [number, number] })}
                max={10}
                min={0}
                step={0.5}
                className="w-full"
              />
            </div>

            {/* Duration Range */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium block mb-1">משך מינימלי (דקות)</label>
                <Input
                  type="number"
                  placeholder="0"
                  value={filters.duration.min || ''}
                  onChange={(e) => updateFilters({ 
                    duration: { 
                      ...filters.duration, 
                      min: e.target.value ? parseInt(e.target.value) : undefined 
                    } 
                  })}
                />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">משך מקסימלי (דקות)</label>
                <Input
                  type="number"
                  placeholder="∞"
                  value={filters.duration.max || ''}
                  onChange={(e) => updateFilters({ 
                    duration: { 
                      ...filters.duration, 
                      max: e.target.value ? parseInt(e.target.value) : undefined 
                    } 
                  })}
                />
              </div>
            </div>

            {/* Status Filters */}
            <div className="space-y-2">
              <label className="text-sm font-medium">סטטוס עיבוד</label>
              <div className="flex flex-wrap gap-2">
                {statusOptions.map(status => (
                  <Badge
                    key={status.value}
                    variant={filters.status.includes(status.value) ? 'default' : 'outline'}
                    className="cursor-pointer"
                    onClick={() => toggleStatus(status.value)}
                  >
                    {status.label}
                    {filters.status.includes(status.value) && (
                      <X className="h-3 w-3 ml-1" />
                    )}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Technique Filters */}
            <div className="space-y-2">
              <label className="text-sm font-medium">טכניקות מכירה</label>
              <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                {techniqueOptions.map(technique => (
                  <Badge
                    key={technique}
                    variant={filters.techniques.includes(technique) ? 'default' : 'outline'}
                    className="cursor-pointer text-xs"
                    onClick={() => toggleTechnique(technique)}
                  >
                    {technique}
                    {filters.techniques.includes(technique) && (
                      <X className="h-3 w-3 ml-1" />
                    )}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-4 border-t">
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <Button variant="outline" size="sm" onClick={clearFilters}>
              <X className="h-4 w-4 mr-1" />
              נקה הכל
            </Button>
            
            {onSaveSearch && (
              <Popover open={showSaveDialog} onOpenChange={setShowSaveDialog}>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm">
                    <BookmarkPlus className="h-4 w-4 mr-1" />
                    שמור חיפוש
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80">
                  <div className="space-y-3">
                    <h4 className="font-medium">שמור חיפוש נוכחי</h4>
                    <Input
                      placeholder="שם החיפוש..."
                      value={saveSearchName}
                      onChange={(e) => setSaveSearchName(e.target.value)}
                    />
                    <div className="flex justify-end space-x-2 rtl:space-x-reverse">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowSaveDialog(false)}
                      >
                        ביטול
                      </Button>
                      <Button size="sm" onClick={handleSaveSearch}>
                        <Save className="h-4 w-4 mr-1" />
                        שמור
                      </Button>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            )}
          </div>
          
          <div className="text-sm text-gray-500">
            {getActiveFiltersCount() > 0 && `${getActiveFiltersCount()} פילטרים פעילים`}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};