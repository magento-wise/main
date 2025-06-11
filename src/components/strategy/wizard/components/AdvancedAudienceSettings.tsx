
import React from 'react';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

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

interface AdvancedAudienceSettingsProps {
  strategy: Strategy;
  onUpdateField: (field: keyof Strategy, value: any) => void;
}

const AdvancedAudienceSettings: React.FC<AdvancedAudienceSettingsProps> = ({
  strategy,
  onUpdateField
}) => {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-white mb-4">Audience Profile</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="age-range" className="text-white">Age Range</Label>
            <Select defaultValue="25-34">
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="18-24">18-24</SelectItem>
                <SelectItem value="25-34">25-34</SelectItem>
                <SelectItem value="35-44">35-44</SelectItem>
                <SelectItem value="45-54">45-54</SelectItem>
                <SelectItem value="55+">55+</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div>
            <Label htmlFor="income-level" className="text-white">Income Level</Label>
            <Select defaultValue="middle">
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="budget">Budget-conscious</SelectItem>
                <SelectItem value="middle">Middle income</SelectItem>
                <SelectItem value="premium">High income</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div>
        <Label htmlFor="pain-points" className="text-white">Pain Points & Challenges</Label>
        <Textarea
          id="pain-points"
          placeholder="What challenges does your audience face?"
          className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
          rows={3}
        />
      </div>

      <div>
        <Label htmlFor="desires" className="text-white">Goals & Desires</Label>
        <Textarea
          id="desires"
          placeholder="What does your audience want to achieve?"
          className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
          rows={3}
        />
      </div>
    </div>
  );
};

export default AdvancedAudienceSettings;
