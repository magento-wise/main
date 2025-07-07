import React from 'react';
import { Target, Zap, Heart, ThumbsUp } from 'lucide-react';

interface RelevanceIndicatorProps {
  score: number;
}

const RelevanceIndicator: React.FC<RelevanceIndicatorProps> = ({ score }) => {
  const percentage = Math.min(score, 100);
  const strokeDasharray = `${percentage * 2.51} 251`; // 251 = circumference of circle with radius 40
  
  return (
    <div className="relative w-16 h-16">
      <svg className="w-16 h-16 transform -rotate-90" viewBox="0 0 100 100">
        {/* Background circle */}
        <circle
          cx="50"
          cy="50"
          r="40"
          stroke="rgba(168, 85, 247, 0.2)"
          strokeWidth="8"
          fill="none"
        />
        {/* Progress circle */}
        <circle
          cx="50"
          cy="50"
          r="40"
          stroke={score >= 95 ? "#10B981" : score >= 90 ? "#3B82F6" : "#8B5CF6"}
          strokeWidth="8"
          fill="none"
          strokeDasharray={strokeDasharray}
          strokeLinecap="round"
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-white text-xs font-bold">{score}%</span>
      </div>
    </div>
  );
};

export default RelevanceIndicator;