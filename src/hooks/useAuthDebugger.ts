
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface AuthDebugLog {
  timestamp: string;
  level: 'info' | 'warn' | 'error';
  step: string;
  data: any;
  error?: any;
}

export const useAuthDebugger = () => {
  const [logs, setLogs] = useState<AuthDebugLog[]>([]);

  const addLog = (level: AuthDebugLog['level'], step: string, data: any, error?: any) => {
    const log: AuthDebugLog = {
      timestamp: new Date().toISOString(),
      level,
      step,
      data,
      error
    };
    
    console.log(`🐛 [${level.toUpperCase()}] ${step}:`, data, error || '');
    setLogs(prev => [...prev.slice(-49), log]); // Keep last 50 logs
  };

  const logInfo = (step: string, data: any) => addLog('info', step, data);
  const logWarn = (step: string, data: any) => addLog('warn', step, data);
  const logError = (step: string, data: any, error?: any) => addLog('error', step, data, error);

  const clearLogs = () => setLogs([]);

  // Monitor auth state changes
  useEffect(() => {
    logInfo('Auth Debugger Initialized', { timestamp: new Date().toISOString() });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        logInfo('Auth State Change Event', { 
          event, 
          hasSession: !!session,
          userId: session?.user?.id,
          userEmail: session?.user?.email
        });

        if (event === 'SIGNED_IN' && session) {
          logInfo('User Signed In - Checking Profile', { userId: session.user.id });
          
          try {
            const { data: profile, error: profileError } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', session.user.id)
              .maybeSingle();

            if (profileError) {
              logError('Profile Lookup Failed', { userId: session.user.id }, profileError);
            } else if (profile) {
              logInfo('Profile Found', { profile });
            } else {
              logWarn('No Profile Found', { userId: session.user.id });
            }
          } catch (error) {
            logError('Profile Check Exception', { userId: session.user.id }, error);
          }
        }

        if (event === 'SIGNED_OUT') {
          logInfo('User Signed Out', {});
        }

        if (event === 'TOKEN_REFRESHED') {
          logInfo('Token Refreshed', { userId: session?.user?.id });
        }
      }
    );

    return () => {
      subscription.unsubscribe();
      logInfo('Auth Debugger Cleanup', {});
    };
  }, []);

  return {
    logs,
    logInfo,
    logWarn,
    logError,
    clearLogs
  };
};
