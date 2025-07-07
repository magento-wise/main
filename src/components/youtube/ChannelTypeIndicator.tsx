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
        icon: Shield,
        label: 'Official',
        className: 'bg-blue-600/20 border-blue-500/50 text-blue-300',
        iconColor: 'text-blue-400'
      };
    }
    
    if (channelType?.includes('Expert')) {
      return {
        icon: Star,
        label: 'Expert',
        className: 'bg-yellow-600/20 border-yellow-500/50 text-yellow-300',
        iconColor: 'text-yellow-400'
      };
    }
    
    if (channelType?.includes('Educational')) {
      return {
        icon: GraduationCap,
        label: 'Educational',
        className: 'bg-green-600/20 border-green-500/50 text-green-300',
        iconColor: 'text-green-400'
      };
    }
    
    // Default for high-scoring channels
    if (score >= 90) {
      return {
        icon: Building2,
        label: 'Professional',
        className: 'bg-purple-600/20 border-purple-500/50 text-purple-300',
        iconColor: 'text-purple-400'
      };
    }
    
    return null;
  };

  const config = getTypeConfig();
  
  if (!config) return null;

  const { icon: Icon, label, className, iconColor } = config;

  return (
    <div className={`flex items-center gap-1 px-2 py-1 rounded-full border text-xs font-medium ${className}`}>
      <Icon className={`w-3 h-3 ${iconColor}`} />
      <span>{label}</span>
    </div>
  );
};

export default ChannelTypeIndicator;