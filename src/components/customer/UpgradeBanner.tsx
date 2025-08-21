import React, { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Crown, Sparkles, Zap, TrendingUp } from 'lucide-react';

interface UpgradeBannerProps {
  userId: string;
  onClose?: () => void;
}

const UpgradeBanner: React.FC<UpgradeBannerProps> = ({ userId, onClose }) => {
  const [isVisible, setIsVisible] = useState(true);
  const [isBlinking, setIsBlinking] = useState(true);

  useEffect(() => {
    // Start blinking immediately
    const blinkInterval = setInterval(() => {
      setIsBlinking(prev => !prev);
    }, 500); // Blink every 500ms

    // Hide banner after 4 seconds
    const hideTimer = setTimeout(() => {
      setIsVisible(false);
      if (onClose) onClose();
    }, 4000);

    return () => {
      clearInterval(blinkInterval);
      clearTimeout(hideTimer);
    };
  }, [onClose]);

  if (!isVisible) return null;

  return (
    <div className={`fixed top-4 left-1/2 transform -translate-x-1/2 z-50 transition-all duration-300 ${
      isBlinking ? 'opacity-100' : 'opacity-60'
    }`}>
      <div className="bg-gradient-to-r from-yellow-500/90 via-orange-500/90 to-red-500/90 backdrop-blur-md border border-yellow-400/50 rounded-full px-6 py-3 shadow-2xl shadow-yellow-500/30 animate-pulse">
        <div className="flex items-center gap-3 text-white font-medium">
          <div className="flex items-center gap-2">
            <Crown className="w-4 h-4 text-yellow-300 animate-bounce" />
            <Sparkles className="w-4 h-4 text-orange-300 animate-pulse" />
            <span className="text-sm font-bold">Consider Upgrading</span>
          </div>
          
          <div className="flex items-center gap-2 text-xs">
            <span className="flex items-center gap-1">
              <Zap className="w-3 h-3" />
              More articles
            </span>
            <span className="flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              More channels
            </span>
            <span className="flex items-center gap-1">
              <Crown className="w-3 h-3" />
              Priority processing
            </span>
          </div>

          <Badge variant="outline" className="bg-white/20 border-white/30 text-white text-xs font-bold animate-pulse">
            View Upgrade Options
          </Badge>
        </div>
      </div>
    </div>
  );
};

export default UpgradeBanner; 