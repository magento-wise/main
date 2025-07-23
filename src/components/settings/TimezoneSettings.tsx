import React from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock } from 'lucide-react';
import { timeZones } from '@/data/timeZones';

interface TimezoneSettingsProps {
  timezone: string;
  onTimezoneChange: (timezone: string) => void;
}

export const TimezoneSettings: React.FC<TimezoneSettingsProps> = ({
  timezone,
  onTimezoneChange
}) => {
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
          <Select value={timezone || 'UTC'} onValueChange={onTimezoneChange}>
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
      </CardContent>
    </Card>
  );
};