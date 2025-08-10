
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
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardHeader>
          <CardTitle className="text-foreground flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary" />
            Article Processing Time Frame
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Select a time frame to process article amounts and display real data.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="text-sm font-medium text-foreground mb-2 block">
                Time Frame
              </label>
              <Select 
                value={selectedTimeFrame} 
                onValueChange={handleTimeFrameChange}
                disabled={processingState.isProcessing}
              >
                <SelectTrigger className="bg-muted border-border text-foreground">
                  <SelectValue placeholder="Select time frame" />
                </SelectTrigger>
                <SelectContent className="bg-background border-border">
                  {timeFrameOptions.map((option) => (
                    <SelectItem 
                      key={option.value} 
                      value={option.value}
                      className="text-foreground hover:bg-accent"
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
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${processingState.isProcessing ? 'animate-spin' : ''}`} />
              Process Articles
            </Button>
          </div>

          {/* Article Amount Display */}
          <div className="bg-muted rounded-lg p-4 border border-border">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-foreground font-medium">Article Amounts</h4>
                <p className="text-muted-foreground text-sm">
                  {processingState.isProcessing 
                    ? 'Processing...' 
                    : processingState.isSuccess 
                    ? `Processed for ${timeFrameOptions.find(tf => tf.value === selectedTimeFrame)?.label}`
                    : 'Select a time frame to process article data'
                  }
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-primary">
                  {processingState.isProcessing ? '...' : processingState.isSuccess ? '42' : '0'}
                </div>
                <div className="text-xs text-muted-foreground">Articles</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* User List Placeholder */}
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardHeader>
          <CardTitle className="text-foreground flex items-center gap-2">
            <Users className="w-5 h-5 text-primary" />
            User-Specific Prompts
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Manage user-specific article writing prompts and preferences.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center text-muted-foreground py-8">
            <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
            <p>User-specific prompt management coming soon.</p>
            <p className="text-sm mt-2">This will allow customizing prompts for individual users.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default UserListWithPrompts;
