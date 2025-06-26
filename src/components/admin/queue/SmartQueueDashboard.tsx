
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSmartQueue } from '@/hooks/admin/useSmartQueue';
import { QueueMetricsCard } from './QueueMetricsCard';
import { QueueTable } from './QueueTable';
import { PriorityAdjustmentModal } from './PriorityAdjustmentModal';
import { BulkActionsToolbar } from './BulkActionsToolbar';
import { Settings, TrendingUp, Clock, AlertTriangle } from 'lucide-react';

const SmartQueueDashboard = () => {
  const { queueData, metrics, queueLoading, updatePriority, overridePriority, bulkOperation } = useSmartQueue();
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [showPriorityModal, setShowPriorityModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);

  const handleSelectItem = (itemId: string, selected: boolean) => {
    if (selected) {
      setSelectedItems(prev => [...prev, itemId]);
    } else {
      setSelectedItems(prev => prev.filter(id => id !== itemId));
    }
  };

  const handleSelectAll = (selected: boolean) => {
    if (selected && queueData) {
      setSelectedItems(queueData.map(item => item.id));
    } else {
      setSelectedItems([]);
    }
  };

  const handlePriorityEdit = (item: any) => {
    setEditingItem(item);
    setShowPriorityModal(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Smart Priority Queue</h2>
          <p className="text-gray-300">Intelligent business-driven content processing</p>
        </div>
        <div className="flex space-x-2">
          <Button
            variant="outline"
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            onClick={() => setShowPriorityModal(true)}
          >
            <Settings className="w-4 h-4 mr-2" />
            Queue Settings
          </Button>
        </div>
      </div>

      {/* Queue Metrics */}
      <QueueMetricsCard metrics={metrics} />

      {/* Main Dashboard */}
      <Tabs defaultValue="queue" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 bg-white/10">
          <TabsTrigger value="queue" className="text-white data-[state=active]:bg-purple-600">
            Smart Queue ({queueData?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="analytics" className="text-white data-[state=active]:bg-purple-600">
            Analytics
          </TabsTrigger>
          <TabsTrigger value="settings" className="text-white data-[state=active]:bg-purple-600">
            Settings
          </TabsTrigger>
          <TabsTrigger value="automation" className="text-white data-[state=active]:bg-purple-600">
            Automation
          </TabsTrigger>
        </TabsList>

        <TabsContent value="queue">
          <div className="space-y-4">
            {/* Bulk Actions */}
            {selectedItems.length > 0 && (
              <BulkActionsToolbar
                selectedCount={selectedItems.length}
                onBulkOperation={bulkOperation}
                selectedItems={selectedItems}
                onClearSelection={() => setSelectedItems([])}
              />
            )}

            {/* Queue Table */}
            <QueueTable
              queueData={queueData}
              loading={queueLoading}
              selectedItems={selectedItems}
              onSelectItem={handleSelectItem}
              onSelectAll={handleSelectAll}
              onPriorityEdit={handlePriorityEdit}
              onUrgencyChange={updatePriority}
            />
          </div>
        </TabsContent>

        <TabsContent value="analytics">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <TrendingUp className="w-5 h-5 mr-2" />
                  Processing Trends
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-gray-300">Avg Processing Time</span>
                    <span className="text-white">{metrics?.avgWaitTime || 0} min</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Queue Efficiency</span>
                    <span className="text-green-400">{metrics?.queueHealth || 100}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Processing Speed</span>
                    <span className="text-blue-400">{metrics?.processingSpeed || 6}/hr</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <AlertTriangle className="w-5 h-5 mr-2" />
                  Queue Health
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-gray-300">Queue Backlog</span>
                    <Badge variant={metrics?.totalPending && metrics.totalPending > 10 ? "destructive" : "default"}>
                      {metrics?.totalPending || 0} items
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">Processing Capacity</span>
                    <Badge variant={metrics?.totalProcessing && metrics.totalProcessing > 5 ? "destructive" : "default"}>
                      {metrics?.totalProcessing || 0}/5 slots
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="settings">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Queue Configuration</CardTitle>
              <CardDescription className="text-gray-300">
                Configure priority calculation and processing settings
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <h4 className="text-white font-medium mb-2">Priority Weights</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-gray-300 text-sm">Plan Tier Weight</label>
                      <input
                        type="number"
                        className="w-full mt-1 px-3 py-2 bg-white/10 border border-white/20 rounded text-white"
                        defaultValue="1.0"
                      />
                    </div>
                    <div>
                      <label className="text-gray-300 text-sm">LTV Weight</label>
                      <input
                        type="number"
                        className="w-full mt-1 px-3 py-2 bg-white/10 border border-white/20 rounded text-white"
                        defaultValue="0.5"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-white font-medium mb-2">Processing Limits</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-gray-300 text-sm">Max Concurrent Jobs</label>
                      <input
                        type="number"
                        className="w-full mt-1 px-3 py-2 bg-white/10 border border-white/20 rounded text-white"
                        defaultValue="5"
                      />
                    </div>
                    <div>
                      <label className="text-gray-300 text-sm">Priority Recalc Interval (min)</label>
                      <input
                        type="number"
                        className="w-full mt-1 px-3 py-2 bg-white/10 border border-white/20 rounded text-white"
                        defaultValue="30"
                      />
                    </div>
                  </div>
                </div>

                <Button className="bg-purple-600 hover:bg-purple-700">
                  Save Configuration
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="automation">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Automation Rules</CardTitle>
              <CardDescription className="text-gray-300">
                Configure automatic priority adjustments and notifications
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="flex items-center justify-between p-4 bg-white/5 rounded">
                  <div>
                    <h4 className="text-white font-medium">Auto-prioritize High LTV Customers</h4>
                    <p className="text-gray-300 text-sm">Automatically boost priority for customers with LTV greater than $500</p>
                  </div>
                  <input type="checkbox" className="w-4 h-4" defaultChecked />
                </div>

                <div className="flex items-center justify-between p-4 bg-white/5 rounded">
                  <div>
                    <h4 className="text-white font-medium">Queue Overflow Notifications</h4>
                    <p className="text-gray-300 text-sm">Send alerts when queue exceeds 20 items</p>
                  </div>
                  <input type="checkbox" className="w-4 h-4" defaultChecked />
                </div>

                <div className="flex items-center justify-between p-4 bg-white/5 rounded">
                  <div>
                    <h4 className="text-white font-medium">Customer Wait Time Alerts</h4>
                    <p className="text-gray-300 text-sm">Notify customers when wait time exceeds 2 hours</p>
                  </div>
                  <input type="checkbox" className="w-4 h-4" />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Priority Adjustment Modal */}
      {showPriorityModal && (
        <PriorityAdjustmentModal
          item={editingItem}
          onClose={() => {
            setShowPriorityModal(false);
            setEditingItem(null);
          }}
          onUpdate={overridePriority}
        />
      )}
    </div>
  );
};

export default SmartQueueDashboard;
