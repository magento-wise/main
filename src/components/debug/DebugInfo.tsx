import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Bug, ChevronUp, ChevronDown, X, AlertTriangle } from 'lucide-react';
import { isDeveloperAccount } from '@/components/social/DeveloperOnlyFeature';

interface ErrorLog {
  id: string;
  message: string;
  stack?: string;
  timestamp: Date;
  source: 'console' | 'network' | 'runtime';
  level: 'error' | 'warning' | 'info';
}

const DebugInfo = () => {
  const { user } = useAuth();
  const [errors, setErrors] = useState<ErrorLog[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  // Check if user is developer
  const { data: isDeveloper } = useQuery({
    queryKey: ['isDeveloper', user?.id],
    queryFn: async () => {
      if (!user) return false;
      
      if (isDeveloperAccount(user.email || '')) {
        return true;
      }
      
      const { data, error } = await supabase
        .from('developer_accounts')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (error) {
        console.error('Error checking developer status:', error);
        return false;
      }
      
      return !!data;
    },
    enabled: !!user
  });

  useEffect(() => {
    setIsVisible(!!isDeveloper);
  }, [isDeveloper]);

  useEffect(() => {
    if (!isVisible) return;

    // Capture console errors
    const originalError = console.error;
    const originalWarn = console.warn;
    
    console.error = (...args) => {
      const message = args.map(arg => 
        typeof arg === 'string' ? arg : JSON.stringify(arg)
      ).join(' ');
      
      setErrors(prev => [...prev.slice(-19), {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        message,
        timestamp: new Date(),
        source: 'console',
        level: 'error'
      }]);
      
      originalError.apply(console, args);
    };

    console.warn = (...args) => {
      const message = args.map(arg => 
        typeof arg === 'string' ? arg : JSON.stringify(arg)
      ).join(' ');
      
      setErrors(prev => [...prev.slice(-19), {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        message,
        timestamp: new Date(),
        source: 'console',
        level: 'warning'
      }]);
      
      originalWarn.apply(console, args);
    };

    // Capture unhandled errors
    const handleError = (event: ErrorEvent) => {
      setErrors(prev => [...prev.slice(-19), {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        message: event.message,
        stack: event.error?.stack,
        timestamp: new Date(),
        source: 'runtime',
        level: 'error'
      }]);
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      setErrors(prev => [...prev.slice(-19), {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        message: `Unhandled Promise Rejection: ${event.reason}`,
        timestamp: new Date(),
        source: 'runtime',
        level: 'error'
      }]);
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      console.error = originalError;
      console.warn = originalWarn;
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, [isVisible]);

  const clearErrors = () => {
    setErrors([]);
  };

  const getErrorIcon = (level: string) => {
    switch (level) {
      case 'error':
        return <AlertTriangle className="w-4 h-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      default:
        return <Bug className="w-4 h-4 text-blue-500" />;
    }
  };

  const getBadgeVariant = (level: string) => {
    switch (level) {
      case 'error':
        return 'destructive';
      case 'warning':
        return 'secondary';
      default:
        return 'default';
    }
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-md">
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="mb-2 bg-background/90 backdrop-blur-sm border-border/50"
          >
            <Bug className="w-4 h-4 mr-2" />
            Debug Info
            {errors.length > 0 && (
              <Badge variant="destructive" className="ml-2 px-1 py-0 text-xs">
                {errors.length}
              </Badge>
            )}
            {isOpen ? <ChevronDown className="w-4 h-4 ml-2" /> : <ChevronUp className="w-4 h-4 ml-2" />}
          </Button>
        </CollapsibleTrigger>
        
        <CollapsibleContent>
          <Card className="bg-background/95 backdrop-blur-sm border-border/50 shadow-lg">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">Debug Console</CardTitle>
                <div className="flex items-center space-x-2">
                  {errors.length > 0 && (
                    <Button
                      onClick={clearErrors}
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2"
                    >
                      Clear
                    </Button>
                  )}
                  <Button
                    onClick={() => setIsOpen(false)}
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="pt-0">
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {errors.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No errors detected</p>
                ) : (
                  errors.slice(-10).reverse().map((error) => (
                    <div
                      key={error.id}
                      className="flex items-start space-x-2 p-2 rounded-md bg-muted/50 text-xs"
                    >
                      {getErrorIcon(error.level)}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <Badge variant={getBadgeVariant(error.level)} className="text-xs">
                            {error.level}
                          </Badge>
                          <span className="text-muted-foreground text-xs">
                            {error.timestamp.toLocaleTimeString()}
                          </span>
                        </div>
                        <p className="text-foreground break-words">
                          {error.message}
                        </p>
                        {error.stack && (
                          <details className="mt-1">
                            <summary className="cursor-pointer text-muted-foreground">
                              Stack trace
                            </summary>
                            <pre className="mt-1 text-xs text-muted-foreground whitespace-pre-wrap">
                              {error.stack}
                            </pre>
                          </details>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
};

export default DebugInfo;