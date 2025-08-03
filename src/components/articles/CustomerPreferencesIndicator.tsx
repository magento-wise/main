
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, AlertTriangle, Info } from 'lucide-react';
import { validateCustomerPreferencesIntegration } from '@/utils/contentUtils';

interface CustomerPreferencesIndicatorProps {
  article: any;
  customerSettings: any;
}

export const CustomerPreferencesIndicator: React.FC<CustomerPreferencesIndicatorProps> = ({ 
  article, 
  customerSettings 
}) => {
  const validation = validateCustomerPreferencesIntegration(article, customerSettings);
  
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'bg-green-500/20 text-green-400';
    if (score >= 60) return 'bg-yellow-500/20 text-yellow-400';
    return 'bg-red-500/20 text-red-400';
  };
  
  const getScoreIcon = (score: number) => {
    if (score >= 80) return <CheckCircle className="h-4 w-4" />;
    if (score >= 60) return <AlertTriangle className="h-4 w-4" />;
    return <AlertTriangle className="h-4 w-4" />;
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader className="pb-3">
        <CardTitle className="text-white text-sm flex items-center gap-2">
          {getScoreIcon(validation.score)}
          Customer Preferences Integration
          <Badge className={getScoreColor(validation.score)}>
            {validation.score}%
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {/* Customer Settings Summary */}
        <div className="space-y-2 mb-4">
          <div className="text-xs text-gray-400">Applied Settings:</div>
          <div className="flex flex-wrap gap-1">
            {customerSettings?.contentGoal && (
              <Badge variant="outline" className="text-xs">
                Goal: {customerSettings.contentGoal}
              </Badge>
            )}
            {customerSettings?.communicationStyle && (
              <Badge variant="outline" className="text-xs">
                Style: {customerSettings.communicationStyle}
              </Badge>
            )}
            {customerSettings?.audienceProfile?.ageGroup && (
              <Badge variant="outline" className="text-xs">
                Audience: {customerSettings.audienceProfile.ageGroup}
              </Badge>
            )}
            {customerSettings?.contentLength && (
              <Badge variant="outline" className="text-xs">
                Length: {customerSettings.contentLength}
              </Badge>
            )}
            {customerSettings?.enableLLMO && (
              <Badge variant="outline" className="text-xs">
                LLMO: Enabled
              </Badge>
            )}
          </div>
        </div>
        
        {/* Issues and Recommendations */}
        {validation.issues.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs text-red-400 font-medium">Issues Found:</div>
            {validation.issues.slice(0, 2).map((issue, index) => (
              <div key={index} className="text-xs text-red-300 flex items-start gap-1">
                <AlertTriangle className="h-3 w-3 mt-0.5 flex-shrink-0" />
                {issue}
              </div>
            ))}
          </div>
        )}
        
        {validation.recommendations.length > 0 && (
          <div className="space-y-2 mt-3">
            <div className="text-xs text-blue-400 font-medium">Recommendations:</div>
            {validation.recommendations.slice(0, 2).map((rec, index) => (
              <div key={index} className="text-xs text-blue-300 flex items-start gap-1">
                <Info className="h-3 w-3 mt-0.5 flex-shrink-0" />
                {rec}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
