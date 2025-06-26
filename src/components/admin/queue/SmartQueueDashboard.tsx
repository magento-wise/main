
import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSmartQueue } from '@/hooks/admin/useSmartQueue';
import { QueueMetricsCard } from './QueueMetricsCard';
import { QueueTable } from './QueueTable';
import { PriorityAdjustmentModal } from './PriorityAdjustmentModal';
import { BulkActionsToolbar } from './BulkActionsToolbar';
import { SmartQueueHeader } from './SmartQueueHeader';
import { SmartQueueAnalytics } from './SmartQueueAnalytics';
import { SmartQueueSettings } from './SmartQueueSettings';
import { SmartQueueAutomation } from './SmartQueueAutomation';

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
      <SmartQueueHeader onSettingsClick={() => setShowPriorityModal(true)} />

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
          <SmartQueueAnalytics metrics={metrics} />
        </TabsContent>

        <TabsContent value="settings">
          <SmartQueueSettings />
        </TabsContent>

        <TabsContent value="automation">
          <SmartQueueAutomation />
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
