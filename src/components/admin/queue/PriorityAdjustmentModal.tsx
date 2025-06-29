
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { calculatePriorityScore } from '@/utils/priorityEngine';
import type { SmartQueueItem } from '@/hooks/admin/useSmartQueue';

interface PriorityAdjustmentModalProps {
  item: SmartQueueItem | null;
  onClose: () => void;
  onUpdate: (params: { itemId: string; newScore: number }) => void;
}

export const PriorityAdjustmentModal: React.FC<PriorityAdjustmentModalProps> = ({
  item,
  onClose,
  onUpdate
}) => {
  const [urgencyLevel, setUrgencyLevel] = useState(item?.urgency_level || 'normal');
  const [manualScore, setManualScore] = useState(item?.business_priority_score || 50);
  const [useManualScore, setUseManualScore] = useState(false);

  if (!item) return null;

  const calculatedScore = calculatePriorityScore({
    customerPlan: item.customer_plan as any,
    customerLTV: item.customer_lifetime_value,
    urgencyLevel: urgencyLevel as any,
    hoursWaiting: Math.floor((Date.now() - new Date(item.created_at).getTime()) / (1000 * 60 * 60)),
    retentionRisk: 'medium' // This would be calculated based on support tickets
  });

  const handleSave = () => {
    const finalScore = useManualScore ? manualScore : calculatedScore;
    onUpdate({ itemId: item.id, newScore: finalScore });
    onClose();
  };

  return (
    <Dialog open={!!item} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-white/20">
        <DialogHeader>
          <DialogTitle className="text-white">Adjust Priority - {item.video_title}</DialogTitle>
          <DialogDescription className="text-gray-300">
            Modify the priority calculation for this queue item
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Current Information */}
          <div className="space-y-4">
            <h4 className="text-white font-medium">Current Information</h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-300">Customer:</span>
                <span className="text-white ml-2">{item.customer_name}</span>
              </div>
              <div>
                <span className="text-gray-300">Plan:</span>
                <span className="text-white ml-2 capitalize">{item.customer_plan}</span>
              </div>
              <div>
                <span className="text-gray-300">LTV:</span>
                <span className="text-white ml-2">${item.customer_lifetime_value}</span>
              </div>
              <div>
                <span className="text-gray-300">Current Score:</span>
                <span className="text-white ml-2">{item.business_priority_score}</span>
              </div>
            </div>
          </div>

          {/* Priority Adjustment */}
          <div className="space-y-4">
            <h4 className="text-white font-medium">Priority Adjustment</h4>
            
            <div>
              <Label htmlFor="urgency" className="text-gray-300">Urgency Level</Label>
              <Select value={urgencyLevel} onValueChange={setUrgencyLevel}>
                <SelectTrigger className="bg-white/10 border-white/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="manual-score"
                  checked={useManualScore}
                  onChange={(e) => setUseManualScore(e.target.checked)}
                  className="w-4 h-4"
                />
                <Label htmlFor="manual-score" className="text-gray-300">
                  Use Manual Score Override
                </Label>
              </div>

              {useManualScore ? (
                <div>
                  <Label className="text-gray-300">Manual Priority Score</Label>
                  <Slider
                    value={[manualScore]}
                    onValueChange={(value) => setManualScore(value[0])}
                    max={200}
                    min={0}
                    step={1}
                    className="mt-2"
                  />
                  <div className="flex justify-between text-sm text-gray-400 mt-1">
                    <span>0</span>
                    <span className="text-white">{manualScore}</span>
                    <span>200</span>
                  </div>
                </div>
              ) : (
                <div>
                  <Label className="text-gray-300">Calculated Score</Label>
                  <div className="text-2xl font-bold text-green-400">{calculatedScore}</div>
                  <p className="text-sm text-gray-400">
                    Based on plan tier, LTV, urgency, and time in queue
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSave} className="bg-purple-600 hover:bg-purple-700">
              Apply Changes
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
