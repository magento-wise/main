import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Zap, 
  RefreshCw,
  Activity,
  TrendingUp,
  TrendingDown
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { DashboardStats } from '../types/cronTypes';

interface JobOverviewPanelProps {
  stats: DashboardStats;
  loading?: boolean;
  lastCheckTime: Date;
  onRefresh: () => void;
  isRefreshing?: boolean;
}

const JobOverviewPanel: React.FC<JobOverviewPanelProps> = ({
  stats,
  loading = false,
  lastCheckTime,
  onRefresh,
  isRefreshing = false
}) => {
  // Calculate system health percentage
  const totalJobs = stats.totalJobs;
  const activeJobs = stats.activeJobs;
  const failedJobs = stats.failedJobs;
  const runningJobs = stats.runningJobs;
  
  const healthPercentage = totalJobs > 0 ? ((activeJobs - failedJobs) / totalJobs) * 100 : 100;
  const healthStatus = healthPercentage >= 90 ? 'healthy' : healthPercentage >= 70 ? 'warning' : 'critical';

  // Get health status color and icon
  const getHealthConfig = (status: string) => {
    switch (status) {
      case 'healthy':
        return { color: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/20', icon: CheckCircle };
      case 'warning':
        return { color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/20', icon: AlertTriangle };
      case 'critical':
        return { color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20', icon: XCircle };
      default:
        return { color: 'text-gray-400', bg: 'bg-gray-500/10', border: 'border-gray-500/20', icon: Activity };
    }
  };

  const healthConfig = getHealthConfig(healthStatus);
  const HealthIcon = healthConfig.icon;

  if (loading) {
    return (
      <div className="space-y-4">
        {/* Loading skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="bg-white/5 border-white/10 animate-pulse">
              <CardContent className="p-4">
                <div className="h-4 bg-white/10 rounded w-20 mb-2"></div>
                <div className="h-8 bg-white/10 rounded w-12 mb-2"></div>
                <div className="h-3 bg-white/10 rounded w-24"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header with refresh and last check time */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-semibold text-white">Cron Job Overview</h2>
          <Badge 
            className={`${healthConfig.bg} ${healthConfig.border} ${healthConfig.color} px-3 py-1`}
          >
            <HealthIcon className="w-4 h-4 mr-1" />
            {healthStatus.charAt(0).toUpperCase() + healthStatus.slice(1)}
          </Badge>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Last check indicator */}
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <Clock className="w-4 h-4" />
            <span>Last checked: {formatDistanceToNow(lastCheckTime, { addSuffix: true })}</span>
          </div>
          
          {/* Refresh button */}
          <Button
            onClick={onRefresh}
            disabled={isRefreshing}
            variant="outline"
            size="sm"
            className="bg-white/5 border-white/20 text-white hover:bg-white/10"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Total Jobs */}
        <Card className="bg-blue-500/10 border-blue-500/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-400 text-sm font-medium">Total Jobs</p>
                <p className="text-2xl font-bold text-blue-300">{totalJobs}</p>
                <p className="text-xs text-blue-300">All cron jobs</p>
              </div>
              <Activity className="w-8 h-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>

        {/* Active Jobs */}
        <Card className="bg-green-500/10 border-green-500/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-400 text-sm font-medium">Active Jobs</p>
                <p className="text-2xl font-bold text-green-300">{activeJobs}</p>
                <p className="text-xs text-green-300">
                  {totalJobs > 0 ? `${Math.round((activeJobs / totalJobs) * 100)}% active` : 'No jobs'}
                </p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-400" />
            </div>
          </CardContent>
        </Card>

        {/* Running Jobs */}
        <Card className="bg-purple-500/10 border-purple-500/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-400 text-sm font-medium">Running Now</p>
                <p className="text-2xl font-bold text-purple-300">{runningJobs}</p>
                <p className="text-xs text-purple-300">
                  {runningJobs > 0 ? 'Currently executing' : 'No jobs running'}
                </p>
              </div>
              <Zap className={`w-8 h-8 text-purple-400 ${runningJobs > 0 ? 'animate-pulse' : ''}`} />
            </div>
          </CardContent>
        </Card>

        {/* Failed Jobs */}
        <Card className="bg-red-500/10 border-red-500/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-red-400 text-sm font-medium">Failed Jobs</p>
                <p className="text-2xl font-bold text-red-300">{failedJobs}</p>
                <p className="text-xs text-red-300">
                  {totalJobs > 0 ? `${Math.round((failedJobs / totalJobs) * 100)}% failure rate` : 'No failures'}
                </p>
              </div>
              <XCircle className="w-8 h-8 text-red-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* System Health Bar */}
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <HealthIcon className={`w-5 h-5 ${healthConfig.color}`} />
              <span className="text-white font-medium">System Health</span>
            </div>
            <span className={`text-sm font-semibold ${healthConfig.color}`}>
              {Math.round(healthPercentage)}%
            </span>
          </div>
          
          {/* Health progress bar */}
          <div className="w-full bg-white/10 rounded-full h-2">
            <div 
              className={`h-2 rounded-full transition-all duration-500 ${
                healthStatus === 'healthy' ? 'bg-green-500' :
                healthStatus === 'warning' ? 'bg-yellow-500' : 'bg-red-500'
              }`}
              style={{ width: `${Math.max(0, Math.min(100, healthPercentage))}%` }}
            />
          </div>
          
          {/* Health status description */}
          <div className="mt-2 text-sm text-gray-400">
            {healthStatus === 'healthy' && (
              <div className="flex items-center gap-1">
                <TrendingUp className="w-4 h-4 text-green-400" />
                <span>All systems operational</span>
              </div>
            )}
            {healthStatus === 'warning' && (
              <div className="flex items-center gap-1">
                <AlertTriangle className="w-4 h-4 text-yellow-400" />
                <span>Some jobs may need attention</span>
              </div>
            )}
            {healthStatus === 'critical' && (
              <div className="flex items-center gap-1">
                <TrendingDown className="w-4 h-4 text-red-400" />
                <span>System requires immediate attention</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default JobOverviewPanel;
