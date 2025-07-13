
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { X } from 'lucide-react';

interface Strategy {
  contentGoals: string[];
  targetAudience: string;
  toneStyle: string[];
  contentTopics: string[];
  callToActions: string[];
  brandColors: {
    primary: string;
    secondary: string;
    accent?: string;
  };
  visualStyle: string;
}

interface StrategyEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  field: keyof Strategy | null;
  strategy: Strategy;
  onUpdateField: (field: keyof Strategy, value: any) => void;
}

const StrategyEditModal: React.FC<StrategyEditModalProps> = ({
  isOpen,
  onClose,
  field,
  strategy,
  onUpdateField
}) => {
  const [tempValue, setTempValue] = useState<any>('');
  const [newItem, setNewItem] = useState('');

  React.useEffect(() => {
    if (field && strategy[field]) {
      setTempValue(strategy[field]);
    }
  }, [field, strategy]);

  const handleSave = () => {
    if (field) {
      onUpdateField(field, tempValue);
      onClose();
    }
  };

  const addArrayItem = () => {
    if (newItem.trim() && Array.isArray(tempValue)) {
      setTempValue([...tempValue, newItem.trim()]);
      setNewItem('');
    }
  };

  const removeArrayItem = (index: number) => {
    if (Array.isArray(tempValue)) {
      setTempValue(tempValue.filter((_, i) => i !== index));
    }
  };

  const renderFieldEditor = () => {
    if (!field) return null;

    switch (field) {
      case 'targetAudience':
        return (
          <div className="space-y-4">
            <Label htmlFor="audience" className="text-white">Target Audience</Label>
            <Textarea
              id="audience"
              value={tempValue}
              onChange={(e) => setTempValue(e.target.value)}
              placeholder="Describe your target audience..."
              className="bg-white/10 border-white/20 text-white"
              rows={4}
            />
          </div>
        );

      case 'contentGoals':
      case 'toneStyle':
      case 'contentTopics':
      case 'callToActions':
        return (
          <div className="space-y-4">
            <Label className="text-white">
              {field === 'contentGoals' && 'Content Goals'}
              {field === 'toneStyle' && 'Tone & Style'}
              {field === 'contentTopics' && 'Content Topics'}
              {field === 'callToActions' && 'Call-to-Actions'}
            </Label>
            
            <div className="flex space-x-2">
              <Input
                value={newItem}
                onChange={(e) => setNewItem(e.target.value)}
                placeholder="Add new item..."
                className="bg-white/10 border-white/20 text-white"
                onKeyPress={(e) => e.key === 'Enter' && addArrayItem()}
              />
              <Button onClick={addArrayItem} variant="outline">
                Add
              </Button>
            </div>

            <div className="space-y-2">
              {Array.isArray(tempValue) && tempValue.map((item, index) => (
                <div key={index} className="flex items-center justify-between bg-white/5 p-2 rounded">
                  <span className="text-white">{item}</span>
                  <Button
                    onClick={() => removeArrayItem(index)}
                    variant="ghost"
                    size="sm"
                    className="text-red-400 hover:text-red-300"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        );

      case 'brandColors':
        return (
          <div className="space-y-4">
            <Label className="text-white">Brand Colors</Label>
            <div className="space-y-3">
              <div>
                <Label htmlFor="primary" className="text-gray-300 text-sm">Primary Color</Label>
                <div className="flex items-center space-x-2">
                  <Input
                    id="primary"
                    type="color"
                    value={tempValue.primary}
                    onChange={(e) => setTempValue({...tempValue, primary: e.target.value})}
                    className="w-12 h-8 p-0 border-none"
                  />
                  <Input
                    value={tempValue.primary}
                    onChange={(e) => setTempValue({...tempValue, primary: e.target.value})}
                    className="bg-white/10 border-white/20 text-white"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="secondary" className="text-gray-300 text-sm">Secondary Color</Label>
                <div className="flex items-center space-x-2">
                  <Input
                    id="secondary"
                    type="color"
                    value={tempValue.secondary}
                    onChange={(e) => setTempValue({...tempValue, secondary: e.target.value})}
                    className="w-12 h-8 p-0 border-none"
                  />
                  <Input
                    value={tempValue.secondary}
                    onChange={(e) => setTempValue({...tempValue, secondary: e.target.value})}
                    className="bg-white/10 border-white/20 text-white"
                  />
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gray-900 border-gray-700 text-white max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl">
            Edit {field && field.charAt(0).toUpperCase() + field.slice(1)}
          </DialogTitle>
          <DialogDescription className="text-gray-300">
            Modify the selected strategy element
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          {renderFieldEditor()}
          
          <div className="flex justify-end space-x-2">
            <Button onClick={onClose} variant="outline">
              Cancel
            </Button>
            <Button onClick={handleSave} className="bg-blue-600 hover:bg-blue-700">
              Save Changes
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default StrategyEditModal;
