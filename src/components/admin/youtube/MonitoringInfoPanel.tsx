
import React from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Info, AlertTriangle, CheckCircle, Clock, Zap, Settings } from 'lucide-react';

const MonitoringInfoPanel = () => {
  return (
    <div className="space-y-4">
      {/* System Status Alert */}
      <Alert className="border-blue-500/20 bg-blue-500/10">
        <Info className="h-4 w-4 text-blue-400" />
        <AlertDescription className="text-blue-300">
          <div className="space-y-2">
            <p className="font-medium">Monitoring System Status</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
              <div className="flex items-center">
                <CheckCircle className="w-3 h-3 mr-1 text-green-400" />
                API Keys: Healthy
              </div>
              <div className="flex items-center">
                <Clock className="w-3 h-3 mr-1 text-blue-400" />
                Next Check: 2h 15m
              </div>
              <div className="flex items-center">
                <Zap className="w-3 h-3 mr-1 text-yellow-400" />
                Queue: 3 pending
              </div>
            </div>
          </div>
        </AlertDescription>
      </Alert>

      {/* Process Flow Information */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center text-sm">
            <Settings className="w-4 h-4 mr-2" />
            Monitoring Process Flow
          </CardTitle>
          <CardDescription className="text-gray-400 text-xs">
            How the automated monitoring system works
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Process Steps */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="flex items-start space-x-3">
                  <Badge variant="outline" className="bg-blue-500/20 text-blue-400 border-blue-500/30">1</Badge>
                  <div>
                    <p className="text-white text-sm font-medium">Channel Scanning</p>
                    <p className="text-gray-400 text-xs">Check all active channels for new videos</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <Badge variant="outline" className="bg-green-500/20 text-green-400 border-green-500/30">2</Badge>
                  <div>
                    <p className="text-white text-sm font-medium">Video Analysis</p>
                    <p className="text-gray-400 text-xs">Extract transcripts and analyze content</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <Badge variant="outline" className="bg-purple-500/20 text-purple-400 border-purple-500/30">3</Badge>
                  <div>
                    <p className="text-white text-sm font-medium">Article Generation</p>
                    <p className="text-gray-400 text-xs">Create SEO-optimized articles using AI</p>
                  </div>
                </div>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-start space-x-3">
                  <Badge variant="outline" className="bg-orange-500/20 text-orange-400 border-orange-500/30">4</Badge>
                  <div>
                    <p className="text-white text-sm font-medium">Banner Creation</p>
                    <p className="text-gray-400 text-xs">Generate branded banners for articles</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <Badge variant="outline" className="bg-red-500/20 text-red-400 border-red-500/30">5</Badge>
                  <div>
                    <p className="text-white text-sm font-medium">Quality Review</p>
                    <p className="text-gray-400 text-xs">Add to review queue for approval</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <Badge variant="outline" className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30">6</Badge>
                  <div>
                    <p className="text-white text-sm font-medium">Publication</p>
                    <p className="text-gray-400 text-xs">Auto-publish or manual publishing</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Error Handling Info */}
            <div className="mt-6 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
              <div className="flex items-start space-x-2">
                <AlertTriangle className="w-4 h-4 text-yellow-400 mt-0.5" />
                <div>
                  <p className="text-yellow-300 text-sm font-medium">Error Handling & Recovery</p>
                  <p className="text-yellow-200/80 text-xs mt-1">
                    The system automatically handles API failures, invalid channels, and quota limits. 
                    Failed operations are logged with detailed error information and can be manually retried.
                  </p>
                </div>
              </div>
            </div>

            {/* Performance Metrics */}
            <div className="grid grid-cols-3 gap-4 mt-4">
              <div className="text-center">
                <div className="text-lg font-bold text-white">~3-5min</div>
                <div className="text-xs text-gray-400">Processing Time</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-white">98.7%</div>
                <div className="text-xs text-gray-400">Success Rate</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-white">24/7</div>
                <div className="text-xs text-gray-400">Monitoring</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default MonitoringInfoPanel;
