
import React from 'react';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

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

interface AdvancedToneVoiceProps {
  strategy: Strategy;
  onUpdateField: (field: keyof Strategy, value: any) => void;
}

const AdvancedToneVoice: React.FC<AdvancedToneVoiceProps> = ({
  strategy,
  onUpdateField
}) => {
  const toneOptions = [
    'Professional', 'Friendly', 'Authoritative', 'Conversational',
    'Inspirational', 'Educational', 'Humorous', 'Bold',
    'Empathetic', 'Direct', 'Sophisticated', 'Casual'
  ];

  const toggleTone = (tone: string) => {
    const currentTones = strategy.toneStyle;
    if (currentTones.includes(tone)) {
      onUpdateField('toneStyle', currentTones.filter(t => t !== tone));
    } else {
      onUpdateField('toneStyle', [...currentTones, tone]);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-white mb-4">Tone & Voice Selection</h3>
        <p className="text-gray-300 mb-4">Select multiple tones that best represent your brand voice:</p>
        
        <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
          {toneOptions.map((tone) => (
            <Button
              key={tone}
              onClick={() => toggleTone(tone)}
              variant={strategy.toneStyle.includes(tone) ? "default" : "outline"}
              className={`text-sm ${
                strategy.toneStyle.includes(tone)
                  ? 'bg-blue-600 text-white'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {tone}
            </Button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-white mb-4">Selected Tone Combination</h3>
        <div className="flex flex-wrap gap-2">
          {strategy.toneStyle.map((tone) => (
            <Badge key={tone} variant="secondary" className="text-sm">
              {tone}
            </Badge>
          ))}
        </div>
        {strategy.toneStyle.length === 0 && (
          <p className="text-gray-400 text-sm">No tones selected</p>
        )}
      </div>
    </div>
  );
};

export default AdvancedToneVoice;
