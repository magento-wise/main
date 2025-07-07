import React from 'react';
import { Trophy, Award, Medal } from 'lucide-react';

interface AuthorityBadgeProps {
  score: number;
}

const AuthorityBadge: React.FC<AuthorityBadgeProps> = ({ score }) => {
  const getAuthorityConfig = () => {
    if (score >= 95) {
      return {
        className: 'bg-gradient-to-r from-yellow-400 to-orange-500 text-white',
        label: 'Elite'
      };
    }
    
    if (score >= 90) {
      return {
        className: 'bg-gradient-to-r from-blue-500 to-purple-600 text-white',
        label: 'Expert'
      };
    }
    
    if (score >= 80) {
      return {
        className: 'bg-gradient-to-r from-green-500 to-blue-500 text-white',
        label: 'Authority'
      };
    }
    
    if (score >= 70) {
      return {
        className: 'bg-gradient-to-r from-purple-500 to-pink-500 text-white',
        label: 'Trusted'
      };
    }
    
    return {
      className: 'bg-gray-600 text-gray-300',
      label: 'Standard'
    };
  };

  const { className, label } = getAuthorityConfig();

  return (
    <div className={`px-2 py-1 rounded-full text-xs font-bold ${className}`}>
      {label} {score}
    </div>
  );
};

export default AuthorityBadge;