import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Lightbulb, Zap, Flame, Target, TrendingUp, 
  Calendar, Clock, Award, Rocket, Star
} from 'lucide-react';

interface UserStats {
  totalArticles: number;
  approvedArticles: number;
  authorityLevel: number;
  streak: number;
  thisMonthCount: number;
  successRate: number;
}

interface SmartAlertsProps {
  stats: UserStats;
  pendingCount: number;
}

export const SmartAlerts: React.FC<SmartAlertsProps> = ({ stats, pendingCount }) => {
  const alerts = React.useMemo(() => {
    const alertsList = [];
    
    // Dynamic alerts based on user data
    if (pendingCount > 0) {
      alertsList.push({
        icon: Lightbulb,
        text: `Approve ${pendingCount} articles now to unlock 'Speed Editor' badge!`,
        color: 'text-yellow-400',
        bgColor: 'bg-yellow-500/10',
        borderColor: 'border-yellow-500/30'
      });
    }

    if (stats.streak >= 5) {
      alertsList.push({
        icon: Flame,
        text: `Daily streak: ${stats.streak} days – +20 XP per action`,
        color: 'text-red-400',
        bgColor: 'bg-red-500/10',
        borderColor: 'border-red-500/30'
      });
    }

    if (stats.successRate >= 90) {
      alertsList.push({
        icon: Target,
        text: 'Quality bonus available: +100 XP for 95%+ articles',
        color: 'text-green-400',
        bgColor: 'bg-green-500/10',
        borderColor: 'border-green-500/30'
      });
    }

    const articlesToNextLevel = Math.max(0, ((Math.floor(stats.authorityLevel / 10) + 1) * 10 * 5) - stats.approvedArticles);
    if (articlesToNextLevel <= 10 && articlesToNextLevel > 0) {
      alertsList.push({
        icon: Award,
        text: `You're ${articlesToNextLevel} articles away from 'Authority Expert' level!`,
        color: 'text-purple-400',
        bgColor: 'bg-purple-500/10',
        borderColor: 'border-purple-500/30'
      });
    }

    // Day-based insights
    const dayOfWeek = new Date().getDay();
    const dayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dayOfWeek];
    
    if (dayOfWeek === 2) { // Tuesday
      alertsList.push({
        icon: TrendingUp,
        text: `${dayName} is your best publishing day - schedule now!`,
        color: 'text-blue-400',
        bgColor: 'bg-blue-500/10',
        borderColor: 'border-blue-500/30'
      });
    }

    // Motivational messages based on progress
    if (stats.thisMonthCount >= 20) {
      alertsList.push({
        icon: Rocket,
        text: 'Amazing! You\'re in the top 10% of active users this month!',
        color: 'text-emerald-400',
        bgColor: 'bg-emerald-500/10',
        borderColor: 'border-emerald-500/30'
      });
    }

    // Time-based alerts
    const hour = new Date().getHours();
    if (hour >= 9 && hour <= 17 && stats.streak > 0) {
      alertsList.push({
        icon: Clock,
        text: 'Peak productivity hours! Great time to review and approve content.',
        color: 'text-cyan-400',
        bgColor: 'bg-cyan-500/10',
        borderColor: 'border-cyan-500/30'
      });
    }

    return alertsList;
  }, [stats, pendingCount]);

  if (alerts.length === 0) {
    return null;
  }

  return (
    <Card className="bg-white/10 backdrop-blur-md border-white/20 shadow-lg">
      <CardContent className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {alerts.slice(0, 3).map((alert, index) => {
            const Icon = alert.icon;
            return (
              <div 
                key={index}
                className={`flex items-center gap-4 p-4 rounded-lg border ${alert.bgColor} ${alert.borderColor} transition-all duration-300 hover:scale-105`}
              >
                <Icon className={`w-6 h-6 ${alert.color} flex-shrink-0`} />
                <p className="text-base text-white font-semibold leading-snug">
                  {alert.text}
                </p>
              </div>
            );
          })}
        </div>
        
        {alerts.length > 3 && (
          <div className="mt-4 text-center">
            <Badge variant="secondary" className="text-sm px-3 py-1 bg-blue-500/20 text-blue-200 border border-blue-500/30">
              +{alerts.length - 3} more insights available
            </Badge>
          </div>
        )}
      </CardContent>
    </Card>
  );
};