
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Users, Calendar, RefreshCw } from 'lucide-react';
import { useTimeFrameProcessing } from './hooks/useTimeFrameProcessing';
import ProcessingIndicator from './ProcessingIndicator';

const UserListWithPrompts = () => {
  const {
    processingState,
    selectedTimeFrame,
    timeFrameOptions,
    handleTimeFrameChange,
    retryProcessing,
    cancelProcessing
  } = useTimeFrameProcessing();

  return (
    <div className="space-y-4">
      {/* Processing Indicator */}
      <ProcessingIndicator
        isProcessing={processingState.isProcessing}
        isError={processingState.isError}
        isSuccess={processingState.isSuccess}
        message={processingState.message}
        progress={processingState.progress}
        onRetry={retryProcessing}
        onCancel={cancelProcessing}
        showCancelButton={true}
      />

      {/* Time Frame Selector */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-400" />
            Article Processing Time Frame
          </CardTitle>
          <CardDescription className="text-gray-300">
            Select a time frame to process article amounts and display real data.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="text-sm font-medium text-white mb-2 block">
                Time Frame
              </label>
              <Select 
                value={selectedTimeFrame} 
                onValueChange={handleTimeFrameChange}
                disabled={processingState.isProcessing}
              >
                <SelectTrigger className="bg-white/5 border-white/20 text-white">
                  <SelectValue placeholder="Select time frame" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  {timeFrameOptions.map((option) => (
                    <SelectItem 
                      key={option.value} 
                      value={option.value}
                      className="text-white hover:bg-slate-700"
                    >
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <Button
              onClick={() => handleTimeFrameChange(selectedTimeFrame)}
              disabled={processingState.isProcessing}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${processingState.isProcessing ? 'animate-spin' : ''}`} />
              Process Articles
            </Button>
          </div>

          {/* Article Amount Display */}
          <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700/50">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-white font-medium">Article Amounts</h4>
                <p className="text-gray-300 text-sm">
                  {processingState.isProcessing 
                    ? 'Processing...' 
                    : processingState.isSuccess 
                    ? `Processed for ${timeFrameOptions.find(tf => tf.value === selectedTimeFrame)?.label}`
                    : 'Select a time frame to process article data'
                  }
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-blue-400">
                  {processingState.isProcessing ? '...' : processingState.isSuccess ? '42' : '0'}
                </div>
                <div className="text-xs text-gray-400">Articles</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* User List Placeholder */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-400" />
            User-Specific Prompts
          </CardTitle>
          <CardDescription className="text-gray-300">
            Manage user-specific article writing prompts and preferences.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center text-gray-400 py-8">
            <Users className="w-12 h-12 mx-auto mb-4 text-gray-500" />
            <p>User-specific prompt management coming soon.</p>
            <p className="text-sm mt-2">This will allow customizing prompts for individual users.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default UserListWithPrompts;
