import React from 'react';
import { Target, Zap, Heart, ThumbsUp } from 'lucide-react';

interface RelevanceIndicatorProps {
  score: number;
}

const RelevanceIndicator: React.FC<RelevanceIndicatorProps> = ({ score }) => {
  const getRelevanceConfig = () => {
    if (score >= 95) {
      return {
        icon: Zap,
        color: 'text-green-400',
        bgColor: 'bg-green-400/20',
        borderColor: 'border-green-400/30',
        label: 'Perfect',
        ringColor: 'ring-green-400/30'
      };
    }
    
    if (score >= 85) {
      return {
        icon: Heart,
        color: 'text-emerald-400',
        bgColor: 'bg-emerald-400/20',
        borderColor: 'border-emerald-400/30',
        label: 'Excellent',
        ringColor: 'ring-emerald-400/30'
      };
    }
    
    if (score >= 75) {
      return {
        icon: ThumbsUp,
        color: 'text-blue-400',
        bgColor: 'bg-blue-400/20',
        borderColor: 'border-blue-400/30',
        label: 'Great',
        ringColor: 'ring-blue-400/30'
      };
    }
    
    return {
      icon: Target,
      color: 'text-purple-400',
      bgColor: 'bg-purple-400/20',
      borderColor: 'border-purple-400/30',
      label: 'Good',
      ringColor: 'ring-purple-400/30'
    };
  };

  const { icon: Icon, color, bgColor, borderColor, label, ringColor } = getRelevanceConfig();

  return (
    <div className={`relative flex items-center gap-2 px-3 py-1 rounded-full border ${bgColor} ${borderColor}`}>
      {score >= 95 && (
        <div className={`absolute inset-0 rounded-full ring-2 ${ringColor} animate-pulse`}></div>
      )}
      <Icon className={`w-4 h-4 ${color} relative z-10`} />
      <div className="flex flex-col items-center relative z-10">
        <span className={`text-xs font-bold ${color}`}>{score}%</span>
        <span className="text-xs text-gray-400">{label}</span>
      </div>
    </div>
  );
};

export default RelevanceIndicator;