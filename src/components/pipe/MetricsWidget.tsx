import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LucideIcon } from 'lucide-react';

interface MetricsWidgetProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  color: string;
  trend?: string;
  subtitle?: string;
}

export const MetricsWidget: React.FC<MetricsWidgetProps> = ({
  title,
  value,
  icon: Icon,
  color,
  trend,
  subtitle
}) => {
  const getColorClasses = (color: string) => {
    const colorMap: Record<string, string> = {
      blue: 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800',
      green: 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800',
      red: 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800',
      yellow: 'bg-yellow-50 border-yellow-200 dark:bg-yellow-900/20 dark:border-yellow-800',
      purple: 'bg-purple-50 border-purple-200 dark:bg-purple-900/20 dark:border-purple-800',
      orange: 'bg-orange-50 border-orange-200 dark:bg-orange-900/20 dark:border-orange-800',
      indigo: 'bg-indigo-50 border-indigo-200 dark:bg-indigo-900/20 dark:border-indigo-800',
      gray: 'bg-gray-50 border-gray-200 dark:bg-gray-900/20 dark:border-gray-800'
    };
    return colorMap[color] || colorMap.gray;
  };

  const getIconColorClasses = (color: string) => {
    const colorMap: Record<string, string> = {
      blue: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600',
      green: 'bg-green-100 dark:bg-green-900/30 text-green-600',
      red: 'bg-red-100 dark:bg-red-900/30 text-red-600',
      yellow: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600',
      purple: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600',
      orange: 'bg-orange-100 dark:bg-orange-900/30 text-orange-600',
      indigo: 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600',
      gray: 'bg-gray-100 dark:bg-gray-900/30 text-gray-600'
    };
    return colorMap[color] || colorMap.gray;
  };

  const getTextColorClasses = (color: string) => {
    const colorMap: Record<string, string> = {
      blue: 'text-blue-600 dark:text-blue-400 text-blue-700 dark:text-blue-300 text-blue-500',
      green: 'text-green-600 dark:text-green-400 text-green-700 dark:text-green-300 text-green-500',
      red: 'text-red-600 dark:text-red-400 text-red-700 dark:text-red-300 text-red-500',
      yellow: 'text-yellow-600 dark:text-yellow-400 text-yellow-700 dark:text-yellow-300 text-yellow-500',
      purple: 'text-purple-600 dark:text-purple-400 text-purple-700 dark:text-purple-300 text-purple-500',
      orange: 'text-orange-600 dark:text-orange-400 text-orange-700 dark:text-orange-300 text-orange-500',
      indigo: 'text-indigo-600 dark:text-indigo-400 text-indigo-700 dark:text-indigo-300 text-indigo-500',
      gray: 'text-gray-600 dark:text-gray-400 text-gray-700 dark:text-gray-300 text-gray-500'
    };
    return colorMap[color] || colorMap.gray;
  };

  const [titleColor, valueColor, subtitleColor] = getTextColorClasses(color).split(' ');

  return (
    <Card className={getColorClasses(color)}>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className={`p-2 ${getIconColorClasses(color)} rounded-lg`}>
            <Icon className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <p className={`text-sm ${titleColor} mb-1`}>
              {title}
            </p>
            <p className={`text-xl font-bold ${valueColor}`}>
              {value}
            </p>
            {subtitle && (
              <p className={`text-xs ${subtitleColor} mt-1`}>
                {subtitle}
              </p>
            )}
            {trend && (
              <Badge
                variant="secondary"
                className={`mt-2 text-xs ${getIconColorClasses(color)}`}
              >
                {trend}
              </Badge>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
