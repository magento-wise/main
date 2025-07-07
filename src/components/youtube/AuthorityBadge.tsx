import React from 'react';
import { Trophy, Award, Medal } from 'lucide-react';

interface AuthorityBadgeProps {
  score: number;
}

const AuthorityBadge: React.FC<AuthorityBadgeProps> = ({ score }) => {
  const getAuthorityConfig = () => {
    if (score >= 95) {
      return {
        icon: Trophy,
        color: 'text-yellow-400',
        bgColor: 'bg-yellow-400/20',
        borderColor: 'border-yellow-400/30',
        label: 'Elite'
      };
    }
    
    if (score >= 85) {
      return {
        icon: Award,
        color: 'text-orange-400',
        bgColor: 'bg-orange-400/20',
        borderColor: 'border-orange-400/30',
        label: 'High'
      };
    }
    
    if (score >= 70) {
      return {
        icon: Medal,
        color: 'text-blue-400',
        bgColor: 'bg-blue-400/20',
        borderColor: 'border-blue-400/30',
        label: 'Good'
      };
    }
    
    return {
      icon: Medal,
      color: 'text-gray-400',
      bgColor: 'bg-gray-400/20',
      borderColor: 'border-gray-400/30',
      label: 'Basic'
    };
  };

  const { icon: Icon, color, bgColor, borderColor, label } = getAuthorityConfig();

  return (
    <div className={`flex items-center gap-2 px-3 py-1 rounded-full border ${bgColor} ${borderColor}`}>
      <Icon className={`w-4 h-4 ${color}`} />
      <div className="flex flex-col items-center">
        <span className={`text-xs font-bold ${color}`}>{score}</span>
        <span className="text-xs text-gray-400">{label}</span>
      </div>
    </div>
  );
};

export default AuthorityBadge;