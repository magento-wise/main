import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Shield, GraduationCap, Building2, Star } from 'lucide-react';

interface ChannelTypeIndicatorProps {
  channelType?: string;
  score: number;
}

const ChannelTypeIndicator: React.FC<ChannelTypeIndicatorProps> = ({ channelType, score }) => {
  const getTypeConfig = () => {
    if (channelType?.includes('Official')) {
      return {
        label: 'Official Vendor',
        className: 'bg-blue-600/20 border-blue-500/50 text-blue-300',
        dotColor: 'bg-blue-400',
        animate: 'animate-pulse'
      };
    }
    
    if (score >= 95) {
      return {
        label: 'Perfect Match',
        className: 'bg-green-600/20 border-green-500/50 text-green-300',
        dotColor: 'bg-green-400',
        animate: ''
      };
    }
    
    if (channelType?.includes('Expert')) {
      return {
        label: 'Expert Authority',
        className: 'bg-yellow-600/20 border-yellow-500/50 text-yellow-300',
        dotColor: 'bg-yellow-400',
        animate: ''
      };
    }
    
    return null;
  };

  const config = getTypeConfig();
  
  if (!config) return null;

  const { label, className, dotColor, animate } = config;

  return (
    <div className={`flex items-center gap-1 px-2 py-1 rounded-full border text-xs font-medium ${className}`}>
      <div className={`w-2 h-2 rounded-full ${dotColor} ${animate}`}></div>
      <span>{label}</span>
    </div>
  );
};

export default ChannelTypeIndicator;