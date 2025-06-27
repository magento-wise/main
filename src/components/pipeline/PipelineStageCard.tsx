
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LucideIcon } from 'lucide-react';

interface PipelineStageCardProps {
  name: string;
  count: number;
  icon: LucideIcon;
  color: string;
  isActive?: boolean;
}

const PipelineStageCard = ({ name, count, icon: Icon, color, isActive = false }: PipelineStageCardProps) => {
  const getStageColorClasses = (color: string, isActive: boolean = false) => {
    const baseClasses = {
      slate: 'bg-slate-500/20 border-slate-400/30 text-slate-200',
      emerald: 'bg-emerald-500/20 border-emerald-400/30 text-emerald-200',
      blue: 'bg-blue-500/20 border-blue-400/30 text-blue-200',
      green: 'bg-green-500/20 border-green-400/30 text-green-200'
    };
    
    const activeGlow = {
      slate: '',
      emerald: '',
      blue: 'shadow-blue-500/50 shadow-lg animate-pulse',
      green: ''
    };

    return `${baseClasses[color]} ${isActive ? activeGlow[color] : ''}`;
  };

  return (
    <div className={`
      relative p-6 rounded-2xl border backdrop-blur-sm transition-all duration-300
      hover:scale-105 hover:shadow-2xl cursor-pointer
      ${getStageColorClasses(color, isActive)}
      ${isActive ? 'animate-pulse' : ''}
    `}>
      <div className="flex items-center justify-between mb-4">
        <Icon className={`w-8 h-8 ${isActive ? 'animate-spin' : ''}`} />
        <Badge className={`${getStageColorClasses(color)} px-3 py-1 font-bold text-lg`}>
          {count}
        </Badge>
      </div>
      
      <h3 className="font-semibold text-lg mb-2">{name}</h3>
      
      {isActive && (
        <div className="mt-4">
          <div className="flex justify-between text-sm mb-2">
            <span>Processing</span>
            <span>65%</span>
          </div>
          <div className="w-full bg-slate-700/50 rounded-full h-2 overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-blue-500 to-blue-400 rounded-full relative overflow-hidden animate-shimmer"
              style={{ width: '65%' }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PipelineStageCard;
