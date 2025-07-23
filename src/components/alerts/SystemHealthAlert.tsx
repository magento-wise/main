import React, { useEffect, useState } from 'react';
import { X, AlertTriangle, AlertCircle, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';

export type AlertType = 'critical' | 'high' | 'medium';

export interface SystemAlert {
  id: string;
  type: AlertType;
  title: string;
  message: string;
  timestamp: Date;
  autoDissmiss?: boolean;
  dismissTime?: number; // in seconds
}

interface SystemHealthAlertProps {
  alerts: SystemAlert[];
  onDismiss: (id: string) => void;
}

export function SystemHealthAlert({ alerts, onDismiss }: SystemHealthAlertProps) {
  const [visibleAlerts, setVisibleAlerts] = useState<string[]>([]);
  const [dismissTimers, setDismissTimers] = useState<Record<string, NodeJS.Timeout>>({});
  const [progressTimers, setProgressTimers] = useState<Record<string, number>>({});
  const [popupAlertsEnabled, setPopupAlertsEnabled] = useState(true);

  // Check if popup alerts are enabled
  useEffect(() => {
    const checkPopupSetting = async () => {
      try {
        const { data, error } = await supabase
          .from('system_controls')
          .select('setting_value')
          .eq('setting_key', 'health_alerts_popup_enabled')
          .single();

        if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
          throw error;
        }

        setPopupAlertsEnabled(data?.setting_value === 'true' || data?.setting_value === true || !data);
      } catch (error) {
        console.error('Error checking popup alerts setting:', error);
      }
    };

    checkPopupSetting();
  }, []);

  // Show new alerts with slide-down animation
  useEffect(() => {
    alerts.forEach(alert => {
      if (!visibleAlerts.includes(alert.id)) {
        setVisibleAlerts(prev => [...prev, alert.id]);
        
        // Set up auto-dismiss timer
        if (alert.autoDissmiss && alert.dismissTime) {
          const timer = setTimeout(() => {
            handleDismiss(alert.id);
          }, alert.dismissTime * 1000);
          
          setDismissTimers(prev => ({ ...prev, [alert.id]: timer }));
          
          // Progress timer
          let progress = 100;
          const progressTimer = setInterval(() => {
            progress -= (100 / (alert.dismissTime! * 10));
            setProgressTimers(prev => ({ ...prev, [alert.id]: Math.max(0, progress) }));
            
            if (progress <= 0) {
              clearInterval(progressTimer);
            }
          }, 100);
        }
      }
    });
  }, [alerts]);

  const handleDismiss = (id: string) => {
    setVisibleAlerts(prev => prev.filter(alertId => alertId !== id));
    
    // Clear timers
    if (dismissTimers[id]) {
      clearTimeout(dismissTimers[id]);
      setDismissTimers(prev => {
        const { [id]: removed, ...rest } = prev;
        return rest;
      });
    }
    
    setProgressTimers(prev => {
      const { [id]: removed, ...rest } = prev;
      return rest;
    });
    
    // Call parent dismiss after animation
    setTimeout(() => onDismiss(id), 300);
  };

  const getAlertStyles = (type: AlertType) => {
    switch (type) {
      case 'critical':
        return 'bg-destructive/90 text-destructive-foreground border-destructive';
      case 'high':
        return 'bg-orange-600/90 text-white border-orange-500';
      case 'medium':
        return 'bg-yellow-600/90 text-white border-yellow-500';
      default:
        return 'bg-muted text-muted-foreground border-border';
    }
  };

  const getIcon = (type: AlertType) => {
    switch (type) {
      case 'critical':
        return <AlertTriangle className="h-5 w-5" />;
      case 'high':
        return <AlertCircle className="h-5 w-5" />;
      case 'medium':
        return <Info className="h-5 w-5" />;
      default:
        return <Info className="h-5 w-5" />;
    }
  };

  if (alerts.length === 0 || !popupAlertsEnabled) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-50 pointer-events-none">
      {alerts.map((alert) => {
        const isVisible = visibleAlerts.includes(alert.id);
        const progress = progressTimers[alert.id] || 100;
        
        return (
          <div
            key={alert.id}
            className={cn(
              "transform transition-transform duration-300 ease-out pointer-events-auto",
              isVisible ? "translate-y-0" : "-translate-y-full"
            )}
          >
            <div className={cn(
              "mx-4 mt-2 p-4 rounded-lg border shadow-lg backdrop-blur-sm",
              "flex items-start gap-3 relative overflow-hidden",
              getAlertStyles(alert.type)
            )}>
              {/* Progress bar for auto-dismiss */}
              {alert.autoDissmiss && alert.dismissTime && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/20">
                  <div 
                    className="h-full bg-white/40 transition-all duration-100"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              )}
              
              {/* Alert icon */}
              <div className="flex-shrink-0 mt-0.5">
                {getIcon(alert.type)}
              </div>
              
              {/* Alert content */}
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-sm">{alert.title}</h4>
                <p className="text-sm opacity-90 mt-1">{alert.message}</p>
                <p className="text-xs opacity-75 mt-2">
                  {alert.timestamp.toLocaleTimeString()}
                </p>
              </div>
              
              {/* Dismiss button */}
              <button
                onClick={() => handleDismiss(alert.id)}
                className="flex-shrink-0 p-1 rounded hover:bg-black/20 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}