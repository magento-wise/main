import { useState, useEffect } from 'react';

interface NetworkStatus {
  isOnline: boolean;
  isReconnecting: boolean;
  lastOnline: Date | null;
}

export const useNetworkStatus = () => {
  const [networkStatus, setNetworkStatus] = useState<NetworkStatus>({
    isOnline: navigator.onLine,
    isReconnecting: false,
    lastOnline: navigator.onLine ? new Date() : null
  });

  useEffect(() => {
    const handleOnline = () => {
      console.log('🌐 Network: Back online');
      setNetworkStatus(prev => ({
        ...prev,
        isOnline: true,
        isReconnecting: false,
        lastOnline: new Date()
      }));
    };

    const handleOffline = () => {
      console.log('🌐 Network: Gone offline');
      setNetworkStatus(prev => ({
        ...prev,
        isOnline: false,
        isReconnecting: false
      }));
    };

    // Add event listeners
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Cleanup
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const setReconnecting = (reconnecting: boolean) => {
    setNetworkStatus(prev => ({
      ...prev,
      isReconnecting: reconnecting
    }));
  };

  return {
    ...networkStatus,
    setReconnecting
  };
};