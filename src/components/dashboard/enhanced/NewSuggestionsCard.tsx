import React, { useState } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Lightbulb, 
  Clock, 
  Settings, 
  Play, 
  RefreshCw, 
  Loader2,
  Youtube,
  AlertTriangle
} from 'lucide-react';
import { useChannelScanStatus } from '@/hooks/useRealProcessingStatus';
import { useManualScan } from '@/hooks/useManualScan';
import { JobQueueModal } from './JobQueueModal';

interface NewSuggestionsCardProps {
  count: number;
  onViewQueue?: () => void;
}

export const NewSuggestionsCard: React.FC<NewSuggestionsCardProps> = ({ 
  count, 
  onViewQueue 
}) => {
  const scanStatus = useChannelScanStatus();
  const { triggerManualScan, isScanning: isManualScanning } = useManualScan();
  const [showQueueModal, setShowQueueModal] = useState(false);

  return (
    <>
      <Card className="border-l-4 border-l-yellow-400 hover:shadow-md transition-shadow">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-yellow-600" />
              <h3 className="font-semibold text-gray-900">New Suggestions</h3>
              <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                {count}
              </Badge>
            </div>
            
            {/* REAL scanning status - only show when actually scanning */}
            {scanStatus.isScanning || isManualScanning ? (
              <div className="flex items-center gap-2 text-blue-600">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-xs font-medium">
                  {isManualScanning ? 'Manual scan in progress...' : `Scanning ${scanStatus.channelsBeingScanned} channels...`}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-gray-500">
                <Clock className="h-4 w-4" />
                <span className="text-xs">
                  Next scan in {scanStatus.nextScanIn}
                </span>
              </div>
            )}
          </div>
          
          <p className="text-sm text-muted-foreground">
            Fresh article ideas and topic suggestions ready for development
          </p>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Channel Status Panel */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-600 font-medium">Channel Status:</span>
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-6 px-2 text-xs"
                onClick={() => setShowQueueModal(true)}
              >
                <Settings className="h-3 w-3 mr-1" />
                View Queue
              </Button>
            </div>
            
            {/* Last Activity Info */}
            {scanStatus.lastActivity && (
              <div className="text-xs text-green-400 bg-green-50 p-2 rounded border border-green-200">
                <div className="flex items-center justify-between">
                  <span className="text-green-400">
                    <strong>Last scan:</strong> {new Date(scanStatus.lastActivity).toLocaleString()}
                  </span>
                  <span className="text-green-600 font-medium">
                    Found {scanStatus.newVideosFound} new videos
                  </span>
                </div>
              </div>
            )}

            {/* Scanning Progress */}
            {scanStatus.isScanning && (
              <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Youtube className="h-4 w-4 text-blue-600" />
                  <span className="text-sm font-medium text-blue-800">
                    Active Channel Scan
                  </span>
                </div>
                <div className="text-xs text-blue-700">
                  Checking {scanStatus.channelsBeingScanned} channels for new content...
                </div>
              </div>
            )}
          </div>

          {/* Content Area */}
          {count > 0 ? (
            <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb className="h-4 w-4 text-green-600" />
                <span className="text-sm font-medium text-green-800">
                  {count} New Suggestions Ready
                </span>
              </div>
              <p className="text-xs text-green-700 mb-3">
                Fresh content ideas are available for review and development.
              </p>
              <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white">
                <Play className="h-4 w-4 mr-1" />
                Review Suggestions
              </Button>
            </div>
          ) : (
            /* Empty State with Action */
            <div className="text-center py-8 border-2 border-dashed border-gray-200 rounded-lg">
              <Play className="h-8 w-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-600 mb-3">No new suggestions</p>
              <p className="text-xs text-gray-500 mb-4">
                {scanStatus.isScanning 
                  ? 'Scanning channels for new content...' 
                  : 'Trigger a manual scan to find new content ideas'
                }
              </p>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={triggerManualScan}
                disabled={isManualScanning || scanStatus.isScanning}
              >
                {isManualScanning ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                    Starting...
                  </>
                ) : scanStatus.isScanning ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                    Scanning...
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4 mr-1" />
                    Scan Channels Now
                  </>
                )}
              </Button>
            </div>
          )}

          {/* System Status Indicator */}
          {!scanStatus.isScanning && scanStatus.channelsBeingScanned === 0 && (
            <div className="flex items-center gap-2 text-xs text-amber-600 bg-amber-50 p-2 rounded">
              <AlertTriangle className="h-3 w-3" />
              <span>No channels currently being monitored</span>
            </div>
          )}
        </CardContent>
      </Card>
      
      {/* Job Queue Modal */}
      <JobQueueModal 
        stage="new_suggestions"
        isOpen={showQueueModal}
        onClose={() => setShowQueueModal(false)}
      />
    </>
  );
};