import React, { useState, useEffect, useContext, createContext } from 'react';
import { X, Clock, CheckCircle, AlertCircle, Loader2, Copy, Check } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

export interface ProcessingNotification {
  id: string;
  title: string;
  type: 'processing' | 'success' | 'error';
  message: string;
  estimatedTime?: number; // in seconds
  startTime: number;
  progress?: number; // 0-100
  autoClose?: boolean;
}

interface NotificationContextType {
  notifications: ProcessingNotification[];
  addNotification: (notification: Omit<ProcessingNotification, 'id' | 'startTime'>) => string;
  updateNotification: (id: string, updates: Partial<ProcessingNotification>) => void;
  removeNotification: (id: string) => void;
  clearAll: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const useProcessingNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useProcessingNotifications must be used within ProcessingNotificationProvider');
  }
  return context;
};

export const ProcessingNotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<ProcessingNotification[]>([]);

  const addNotification = (notification: Omit<ProcessingNotification, 'id' | 'startTime'>) => {
    const id = `notification-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newNotification: ProcessingNotification = {
      ...notification,
      id,
      startTime: Date.now(),
    };
    
    setNotifications(prev => [...prev, newNotification]);
    return id;
  };

  const updateNotification = (id: string, updates: Partial<ProcessingNotification>) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === id ? { ...notification, ...updates } : notification
      )
    );
  };

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(notification => notification.id !== id));
  };

  const clearAll = () => {
    setNotifications([]);
  };

  // Auto-remove success/error notifications after 5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setNotifications(prev => 
        prev.filter(notification => {
          if (notification.autoClose && (notification.type === 'success' || notification.type === 'error')) {
            const timeSinceStart = (Date.now() - notification.startTime) / 1000;
            return timeSinceStart < 5;
          }
          return true;
        })
      );
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <NotificationContext.Provider value={{
      notifications,
      addNotification,
      updateNotification,
      removeNotification,
      clearAll
    }}>
      {children}
      <ProcessingNotificationDisplay />
    </NotificationContext.Provider>
  );
};

const ProcessingNotificationDisplay: React.FC = () => {
  const { notifications, removeNotification } = useProcessingNotifications();
  
  // Show max 3 notifications
  const visibleNotifications = notifications.slice(-3);

  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2">
      {visibleNotifications.map((notification, index) => (
        <NotificationCard 
          key={notification.id} 
          notification={notification} 
          onRemove={() => removeNotification(notification.id)}
          index={index}
        />
      ))}
    </div>
  );
};

const NotificationCard: React.FC<{ 
  notification: ProcessingNotification; 
  onRemove: () => void;
  index: number;
}> = ({ notification, onRemove, index }) => {
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isCopied, setIsCopied] = useState(false);

  const copyToClipboard = async () => {
    const text = `${notification.title}\n${notification.message}`;
    try {
      await navigator.clipboard.writeText(text);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy notification: ', err);
    }
  };

  useEffect(() => {
    const timer = setInterval(() => {
      const elapsed = (Date.now() - notification.startTime) / 1000;
      setTimeElapsed(elapsed);
      
      // Calculate progress based on estimated time
      if (notification.estimatedTime && notification.type === 'processing') {
        const progressPercent = Math.min((elapsed / notification.estimatedTime) * 100, 95);
        setProgress(progressPercent);
      }
    }, 500);

    return () => clearInterval(timer);
  }, [notification.startTime, notification.estimatedTime, notification.type]);

  const getIcon = () => {
    switch (notification.type) {
      case 'processing':
        return <Loader2 className="w-5 h-5 animate-spin text-blue-400" />;
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-400" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-400" />;
      default:
        return <Clock className="w-5 h-5 text-gray-400" />;
    }
  };

  const getBackgroundColor = () => {
    switch (notification.type) {
      case 'processing':
        return 'bg-blue-900/90 border-blue-500/30';
      case 'success':
        return 'bg-green-900/90 border-green-500/30';
      case 'error':
        return 'bg-red-900/90 border-red-500/30';
      default:
        return 'bg-gray-900/90 border-gray-500/30';
    }
  };

  const formatTime = (seconds: number) => {
    if (seconds < 60) return `${Math.floor(seconds)}s`;
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}m ${remainingSeconds}s`;
  };

  return (
    <Card className={`
      ${getBackgroundColor()}
      backdrop-blur-md 
      border 
      p-4 
      min-w-[320px] 
      max-w-[400px] 
      shadow-lg 
      animate-slide-in-right
      transition-all 
      duration-300
      ${index > 0 ? 'opacity-80' : ''}
    `}>
      <div className="flex items-start justify-between">
        <div className="flex items-start space-x-3 flex-1">
          <div className="flex-shrink-0 mt-0.5">
            {getIcon()}
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium text-white truncate select-text">
                {notification.title}
              </h4>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={copyToClipboard}
                  className="h-6 w-6 p-0 hover:bg-white/10 text-white/70 hover:text-white"
                  title="Copy message"
                >
                  {isCopied ? (
                    <Check className="h-3 w-3 text-green-400" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onRemove}
                  className="h-6 w-6 p-0 hover:bg-white/10 text-white/70 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            </div>
            
            <p className="text-xs text-white/80 mt-1 leading-tight select-text">
              {notification.message}
            </p>
            
            {notification.type === 'processing' && (
              <div className="mt-3 space-y-2">
                <div className="flex items-center justify-between text-xs text-white/60">
                  <span>Progress</span>
                  <span>
                    {formatTime(timeElapsed)}
                    {notification.estimatedTime && (
                      <span className="text-white/40">
                        {" / "}~{formatTime(notification.estimatedTime)}
                      </span>
                    )}
                  </span>
                </div>
                <Progress 
                  value={progress} 
                  className="h-1.5 bg-white/20 [&>div]:bg-blue-400"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};