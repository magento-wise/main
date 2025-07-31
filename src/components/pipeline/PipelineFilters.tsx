import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { X, Filter, Target, Rocket } from 'lucide-react';

interface PipelineFiltersProps {
  onClose: () => void;
}

const PipelineFilters: React.FC<PipelineFiltersProps> = ({ onClose }) => {
  const [channelFilters, setChannelFilters] = useState<string[]>([]);
  const [qualityRange, setQualityRange] = useState([7.0]);
  const [dateRange, setDateRange] = useState('7days');
  const [statusFilters, setStatusFilters] = useState<string[]>(['published', 'ready', 'processing']);

  const mockChannels = [
    { name: 'Neil Patel', count: 23 },
    { name: 'HubSpot', count: 18 },
    { name: 'Rand Fishkin', count: 12 },
    { name: 'Gary Vaynerchuk', count: 8 },
    { name: 'Marketing School', count: 15 },
    { name: 'ConversionXL', count: 9 }
  ];

  const handleChannelToggle = (channel: string, checked: boolean) => {
    if (checked) {
      setChannelFilters(prev => [...prev, channel]);
    } else {
      setChannelFilters(prev => prev.filter(c => c !== channel));
    }
  };

  const handleStatusToggle = (status: string, checked: boolean) => {
    if (checked) {
      setStatusFilters(prev => [...prev, status]);
    } else {
      setStatusFilters(prev => prev.filter(s => s !== status));
    }
  };

  const resetFilters = () => {
    setChannelFilters([]);
    setQualityRange([7.0]);
    setDateRange('7days');
    setStatusFilters(['published', 'ready', 'processing']);
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-white flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Advanced Filters
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-gray-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Channel Filter */}
          <div>
            <Label className="text-white font-medium mb-3 block">📺 Channel Filter</Label>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {mockChannels.map((channel) => (
                <div key={channel.name} className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id={`channel-${channel.name}`}
                      checked={channelFilters.includes(channel.name)}
                      onCheckedChange={(checked) => handleChannelToggle(channel.name, !!checked)}
                      className="border-white/20"
                    />
                    <Label
                      htmlFor={`channel-${channel.name}`}
                      className="text-sm text-gray-300 cursor-pointer"
                    >
                      {channel.name}
                    </Label>
                  </div>
                  <span className="text-xs text-gray-500">({channel.count})</span>
                </div>
              ))}
            </div>
          </div>

          {/* Date Range */}
          <div>
            <Label className="text-white font-medium mb-3 block">📅 Date Range</Label>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <input
                  type="radio"
                  id="24hours"
                  name="dateRange"
                  value="24hours"
                  checked={dateRange === '24hours'}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="text-blue-400"
                />
                <Label htmlFor="24hours" className="text-sm text-gray-300 cursor-pointer">
                  Last 24 hours
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="radio"
                  id="7days"
                  name="dateRange"
                  value="7days"
                  checked={dateRange === '7days'}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="text-blue-400"
                />
                <Label htmlFor="7days" className="text-sm text-gray-300 cursor-pointer">
                  Last 7 days
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="radio"
                  id="30days"
                  name="dateRange"
                  value="30days"
                  checked={dateRange === '30days'}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="text-blue-400"
                />
                <Label htmlFor="30days" className="text-sm text-gray-300 cursor-pointer">
                  Last 30 days
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="radio"
                  id="custom"
                  name="dateRange"
                  value="custom"
                  checked={dateRange === 'custom'}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="text-blue-400"
                />
                <Label htmlFor="custom" className="text-sm text-gray-300 cursor-pointer">
                  Custom range
                </Label>
              </div>
              {dateRange === 'custom' && (
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <Input
                    type="date"
                    className="bg-white/10 border-white/20 text-white"
                    placeholder="From"
                  />
                  <Input
                    type="date"
                    className="bg-white/10 border-white/20 text-white"
                    placeholder="To"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Status Filter */}
          <div>
            <Label className="text-white font-medium mb-3 block">
              <Target className="h-4 w-4 inline mr-1" />
              Status Filter
            </Label>
            <div className="space-y-2">
              {[
                { id: 'published', label: 'Successfully published', icon: '✅' },
                { id: 'ready', label: 'Ready to publish', icon: <Rocket className="h-4 w-4" /> },
                { id: 'processing', label: 'In processing', icon: '🔄' },
                { id: 'issues', label: 'Failed/Issues', icon: '⚠️' },
                { id: 'archived', label: 'Archived', icon: '📦' }
              ].map((status) => (
                <div key={status.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={`status-${status.id}`}
                    checked={statusFilters.includes(status.id)}
                    onCheckedChange={(checked) => handleStatusToggle(status.id, !!checked)}
                    className="border-white/20"
                  />
                  <Label
                    htmlFor={`status-${status.id}`}
                    className="text-sm text-gray-300 cursor-pointer flex items-center gap-2"
                  >
                    <span>{status.icon}</span>
                    {status.label}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          {/* Quality Filter */}
          <div>
            <Label className="text-white font-medium mb-3 block">⭐ Quality Filter</Label>
            <div className="space-y-4">
              <div>
                <Label className="text-sm text-gray-300 mb-2 block">
                  Minimum Quality Score: {qualityRange[0].toFixed(1)}
                </Label>
                <Slider
                  value={qualityRange}
                  onValueChange={setQualityRange}
                  max={10}
                  min={0}
                  step={0.1}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>0.0</span>
                  <span>10.0</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    id="high-quality"
                    name="qualityPreset"
                    onChange={() => setQualityRange([9.0])}
                    className="text-blue-400"
                  />
                  <Label htmlFor="high-quality" className="text-sm text-gray-300 cursor-pointer">
                    High quality (9.0+)
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    id="good-quality"
                    name="qualityPreset"
                    onChange={() => setQualityRange([7.0])}
                    className="text-blue-400"
                  />
                  <Label htmlFor="good-quality" className="text-sm text-gray-300 cursor-pointer">
                    Good quality (7.0+)
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    id="needs-review"
                    name="qualityPreset"
                    onChange={() => setQualityRange([0])}
                    className="text-blue-400"
                  />
                  <Label htmlFor="needs-review" className="text-sm text-gray-300 cursor-pointer">
                    Needs review (&lt;7.0)
                  </Label>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Filter Actions */}
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-white/10">
          <div className="text-sm text-gray-400">
            Filters active: {channelFilters.length + statusFilters.length + (qualityRange[0] > 0 ? 1 : 0)}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={resetFilters}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              Reset All
            </Button>
            <Button
              size="sm"
              onClick={onClose}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              Apply Filters
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default PipelineFilters;