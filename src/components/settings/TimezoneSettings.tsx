import React, { useState } from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Clock, Loader2, CheckCircle } from 'lucide-react';
import { timeZones } from '@/data/timeZones';

interface TimezoneSettingsProps {
  timezone: string;
  onTimezoneChange: (timezone: string) => void;
  isSaving?: boolean;
}

export const TimezoneSettings: React.FC<TimezoneSettingsProps> = ({
  timezone,
  onTimezoneChange,
  isSaving = false
}) => {
  const [localTimezone, setLocalTimezone] = useState(timezone);
  const [hasChanges, setHasChanges] = useState(false);

  const handleTimezoneSelect = (newTimezone: string) => {
    setLocalTimezone(newTimezone);
    setHasChanges(newTimezone !== timezone);
  };

  const handleSave = () => {
    onTimezoneChange(localTimezone);
    setHasChanges(false);
  };

  const handleCancel = () => {
    setLocalTimezone(timezone);
    setHasChanges(false);
  };

  return (
    <Card className="bg-white/5 backdrop-blur border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Clock className="w-5 h-5 text-blue-400" />
          Timezone Settings
        </CardTitle>
        <CardDescription className="text-gray-300">
          Set your preferred timezone for displaying dates and scheduling content
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label htmlFor="timezone" className="text-white">Your Timezone</Label>
          <Select value={localTimezone} onValueChange={handleTimezoneSelect}>
            <SelectTrigger className="bg-white/10 border-white/20 text-white">
              <SelectValue placeholder="Select your timezone" />
            </SelectTrigger>
            <SelectContent className="bg-gray-800 border-gray-700 max-h-[300px]">
              {timeZones.map(tz => (
                <SelectItem key={tz.value} value={tz.value} className="text-white hover:bg-gray-700">
                  {tz.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-gray-400 mt-2">
            This timezone will be used for all dates, scheduling, and content publishing times
          </p>
        </div>

        {/* Current time preview */}
        <div className="p-3 bg-white/5 rounded-lg border border-white/10">
          <div className="text-sm text-gray-300 mb-1">Preview:</div>
          <div className="text-white font-mono text-sm">
            {new Date().toLocaleString('en-US', {
              timeZone: localTimezone,
              year: 'numeric',
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
              timeZoneName: 'short'
            })}
          </div>
        </div>

        {/* Action buttons */}
        {hasChanges && (
          <div className="flex gap-2 pt-2">
            <Button 
              onClick={handleSave}
              disabled={isSaving}
              size="sm"
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
            <Button 
              onClick={handleCancel}
              variant="outline"
              size="sm"
              className="border-white/30 text-white hover:bg-white/10"
            >
              Cancel
            </Button>
          </div>
        )}

        {/* Success indicator */}
        {!hasChanges && !isSaving && timezone && (
          <div className="flex items-center gap-2 text-green-400 text-sm">
            <CheckCircle className="w-4 h-4" />
            Timezone saved successfully
          </div>
        )}
      </CardContent>
    </Card>
  );
};