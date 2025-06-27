
import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Search, Filter } from 'lucide-react';

interface PipelineHeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

const PipelineHeader = ({ searchQuery, onSearchChange }: PipelineHeaderProps) => {
  return (
    <div className="mb-8">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">Content Generation Pipeline</h1>
          <p className="text-gray-300 text-lg">Transform YouTube videos into authority-building articles</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <Button className="bg-blue-600 hover:bg-blue-700 text-white">
            <Plus className="w-4 h-4 mr-2" />
            Add YouTube URL
          </Button>
          <Button variant="outline" className="border-white/20 text-white hover:bg-white/10">
            Fetch Latest Videos
          </Button>
          <Button variant="outline" className="border-white/20 text-white hover:bg-white/10">
            Bulk Process
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Search videos..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10 bg-white/5 border-white/20 text-white placeholder-gray-400"
          />
        </div>
        <Button variant="outline" className="border-white/20 text-white hover:bg-white/10">
          <Filter className="w-4 h-4 mr-2" />
          Channel Filter
        </Button>
      </div>
    </div>
  );
};

export default PipelineHeader;
