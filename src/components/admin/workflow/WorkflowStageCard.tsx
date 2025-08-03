import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, Clock, AlertTriangle, AlertCircle, Eye, RotateCcw, BarChart3, ChevronDown, ChevronUp } from 'lucide-react';
import StageDetailModal from './StageDetailModal';

interface StageData {
  id: string;
  name: string;
  status: 'healthy' | 'warning' | 'error' | 'inactive';
  duration?: string;
  successRate?: number;
  lastActivity?: string;
  details: Record<string, any>;
  count?: number;
}

interface WorkflowStageCardProps {
  data: StageData;
  title: string;
  stageNumber: number;
  icon: React.ReactNode;
  statusText: string;
  metrics: Array<{ label: string; value: string; key: string }>;
  details: Array<{ label: string; value: boolean | string; key: string }>;
}

const WorkflowStageCard: React.FC<WorkflowStageCardProps> = ({
  data,
  title,
  stageNumber,
  icon,
  statusText,
  metrics,
  details
}) => {
  const [isExpanded, setIsExpanded] = useState(true);

  const getStatusBadgeClass = () => {
    switch (data.status) {
      case 'healthy':
        return 'admin-status-healthy';
      case 'warning':
        return 'admin-status-warning';
      case 'error':
        return 'admin-status-error';
      case 'inactive':
        return 'admin-status-inactive';
      default:
        return 'admin-status-inactive';
    }
  };

  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <div className="admin-card h-fit">
      {/* Header */}
      <div className="p-4 border-b border-[hsl(var(--admin-border))]">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold text-[hsl(var(--admin-text-primary))] flex items-center">
            {icon}
            <span className="ml-2">Stage {stageNumber}: {title}</span>
          </h3>
          <div className="flex items-center space-x-2">
            <Badge className={`text-xs px-2 py-1 ${getStatusBadgeClass()}`}>
              {data.status}
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleExpanded}
              className="h-6 w-6 p-0 hover:bg-[hsl(var(--admin-surface-hover))]"
            >
              {isExpanded ? (
                <ChevronUp className="w-4 h-4 text-[hsl(var(--admin-text-muted))]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[hsl(var(--admin-text-muted))]" />
              )}
            </Button>
          </div>
        </div>
        
        {/* Status */}
        <div className="flex items-center space-x-2">
          <span className="text-sm text-[hsl(var(--admin-text-secondary))]">{statusText}</span>
        </div>
      </div>

      {/* Collapsible Content */}
      {isExpanded && (
        <div className="animate-fade-in">
          {/* Content */}
          <div className="p-4 space-y-4">
            {/* Key Metrics */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              {metrics.map((metric) => (
                <div key={metric.key}>
                  <p className="text-[hsl(var(--admin-text-muted))]">{metric.label}</p>
                  <p className="text-[hsl(var(--admin-text-primary))] font-semibold">{metric.value}</p>
                </div>
              ))}
            </div>

            {/* Details */}
            <div className="space-y-2">
              {details.map((detail) => (
                <div key={detail.key} className="flex items-center justify-between text-xs">
                  <span className="text-[hsl(var(--admin-text-muted))]">{detail.label}</span>
                  {typeof detail.value === 'boolean' ? (
                    <span className={`font-semibold ${detail.value ? 'text-[hsl(var(--admin-accent))]' : 'text-red-400'}`}>
                      {detail.value ? '✓' : '✗'}
                    </span>
                  ) : (
                    <span className="text-[hsl(var(--admin-text-primary))] font-semibold">{detail.value}</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="p-4 pt-0">
            <div className="flex space-x-2">
              <StageDetailModal 
                stage={data}
                onRefresh={() => console.log('Refreshing stage:', data.id)}
                onRetry={() => console.log('Retrying stage:', data.id)}
              >
                <Button 
                  size="sm" 
                  className="admin-button-secondary text-xs px-2 py-1 h-7 flex-1"
                >
                  <Eye className="w-3 h-3 mr-1" />
                  View Details
                </Button>
              </StageDetailModal>
              <Button 
                size="sm" 
                className="admin-button-secondary text-xs px-2 py-1 h-7 flex-1"
                onClick={() => console.log('Retrying stage:', data.id)}
              >
                <RotateCcw className="w-3 h-3 mr-1" />
                Retry
              </Button>
              <StageDetailModal 
                stage={data}
                onRefresh={() => console.log('Refreshing stage:', data.id)}
                onRetry={() => console.log('Retrying stage:', data.id)}
              >
                <Button 
                  size="sm" 
                  className="admin-button-secondary text-xs px-2 py-1 h-7 flex-1"
                >
                  <BarChart3 className="w-3 h-3 mr-1" />
                  Stats
                </Button>
              </StageDetailModal>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkflowStageCard;