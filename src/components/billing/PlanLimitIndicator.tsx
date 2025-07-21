import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { useBillingPlan } from '@/hooks/useBillingPlan';
import { Clock, Users, FileText, Zap, AlertCircle, CheckCircle } from 'lucide-react';

interface PlanLimitIndicatorProps {
  showUpgradeButton?: boolean;
  compact?: boolean;
}

export const PlanLimitIndicator = ({ showUpgradeButton = false, compact = false }: PlanLimitIndicatorProps) => {
  const { userLimits, loading, formatScanFrequency, checkArticleLimit } = useBillingPlan();
  const [articleUsage, setArticleUsage] = useState({ used: 0, limit: 0, canCreate: true });

  useEffect(() => {
    const fetchArticleUsage = async () => {
      const usage = await checkArticleLimit();
      setArticleUsage(usage);
    };

    if (userLimits) {
      fetchArticleUsage();
    }
  }, [userLimits, checkArticleLimit]);

  if (loading || !userLimits) {
    return (
      <Card className={compact ? 'p-2' : ''}>
        <CardContent className={compact ? 'p-4' : 'pt-6'}>
          <div className="animate-pulse space-y-2">
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            <div className="h-3 bg-gray-200 rounded w-3/4"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const articleUsagePercentage = (articleUsage.used / articleUsage.limit) * 100;
  const isNearLimit = articleUsagePercentage > 80;
  const isAtLimit = articleUsagePercentage >= 100;

  if (compact) {
    return (
      <Card className="border-l-4 border-l-primary">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <Badge variant="outline" className="mb-2">
                {userLimits.plan_name} Plan
              </Badge>
              <div className="text-sm space-y-1">
                <div className="flex items-center">
                  <FileText className="w-3 h-3 mr-2" />
                  {articleUsage.used} / {articleUsage.limit} articles
                </div>
                <div className="flex items-center">
                  <Clock className="w-3 h-3 mr-2" />
                  Scans every {formatScanFrequency()}
                </div>
              </div>
            </div>
            
            {isAtLimit && (
              <AlertCircle className="w-5 h-5 text-red-500" />
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <Zap className="w-5 h-5 mr-2 text-primary" />
            Plan Limits
          </div>
          <Badge variant={isAtLimit ? 'destructive' : isNearLimit ? 'secondary' : 'default'}>
            {userLimits.plan_name}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Articles Usage */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <FileText className="w-4 h-4 mr-2" />
              <span className="text-sm font-medium">Articles This Month</span>
            </div>
            <span className="text-sm text-muted-foreground">
              {articleUsage.used} / {articleUsage.limit}
            </span>
          </div>
          <Progress 
            value={articleUsagePercentage} 
            className={`h-2 ${isAtLimit ? 'bg-red-100' : isNearLimit ? 'bg-yellow-100' : ''}`}
          />
          {isAtLimit && (
            <div className="flex items-center text-sm text-red-600">
              <AlertCircle className="w-4 h-4 mr-1" />
              Article limit reached
            </div>
          )}
        </div>

        {/* Scan Frequency */}
        <div className="flex items-center justify-between py-2">
          <div className="flex items-center">
            <Clock className="w-4 h-4 mr-2" />
            <span className="text-sm font-medium">Scan Frequency</span>
          </div>
          <span className="text-sm text-muted-foreground">
            {formatScanFrequency()}
          </span>
        </div>

        {/* Max Channels */}
        <div className="flex items-center justify-between py-2">
          <div className="flex items-center">
            <Users className="w-4 h-4 mr-2" />
            <span className="text-sm font-medium">Max Channels</span>
          </div>
          <span className="text-sm text-muted-foreground">
            {userLimits.max_channels}
          </span>
        </div>

        {/* Status Indicator */}
        <div className="pt-2 border-t">
          <div className="flex items-center">
            {isAtLimit ? (
              <>
                <AlertCircle className="w-4 h-4 text-red-500 mr-2" />
                <span className="text-sm text-red-600 font-medium">
                  Plan limits reached
                </span>
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                <span className="text-sm text-green-600 font-medium">
                  Within plan limits
                </span>
              </>
            )}
          </div>
        </div>

        {/* Upgrade Button */}
        {showUpgradeButton && (isNearLimit || isAtLimit) && (
          <Button 
            className="w-full" 
            variant={isAtLimit ? 'default' : 'outline'}
            onClick={() => {
              // Navigate to billing/upgrade page
              window.location.href = '/billing';
            }}
          >
            {isAtLimit ? 'Upgrade Now' : 'Consider Upgrading'}
          </Button>
        )}
      </CardContent>
    </Card>
  );
};