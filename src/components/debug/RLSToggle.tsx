import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { 
  Shield, 
  ShieldOff, 
  AlertTriangle, 
  CheckCircle, 
  XCircle,
  Settings,
  Database,
  Lock,
  Unlock,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface RLSStatus {
  isEnabled: boolean;
  lastChecked: string;
  error?: string;
}

export default function RLSToggle() {
  const [rlsStatus, setRlsStatus] = useState<RLSStatus>({ isEnabled: true, lastChecked: new Date().toISOString() });
  const [isLoading, setIsLoading] = useState(false);
  const [isEmergencyMode, setIsEmergencyMode] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    console.log('🚨 RLS Toggle Component Mounted!');
    checkRLSStatus();
  }, []);

  const checkRLSStatus = async () => {
    try {
      setIsLoading(true);
      
      // Try to call the RLS status function
      const { data, error } = await supabase
        .rpc('get_rls_status');

      if (error) {
        console.error('Error checking RLS status:', error);
        setRlsStatus({
          isEnabled: true, // Assume enabled if we can't check
          lastChecked: new Date().toISOString(),
          error: error.message
        });
      } else {
        setRlsStatus({
          isEnabled: data?.is_enabled ?? true,
          lastChecked: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error('Error checking RLS status:', error);
      setRlsStatus({
        isEnabled: true,
        lastChecked: new Date().toISOString(),
        error: 'Failed to check RLS status'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const toggleRLS = async (enable: boolean) => {
    try {
      setIsLoading(true);
      
      // Try to call the RLS toggle function
      const { data, error } = await supabase
        .rpc('toggle_rls_globally', { enable_rls: enable });

      if (error) {
        console.error('Error toggling RLS:', error);
        throw error;
      }

      setRlsStatus({
        isEnabled: enable,
        lastChecked: new Date().toISOString()
      });

      // Show success message
      console.log(`RLS ${enable ? 'enabled' : 'disabled'} successfully`);
      
    } catch (error) {
      console.error('Error toggling RLS:', error);
      // Fallback: try direct API call
      try {
        const response = await fetch('/api/rls-toggle/status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: enable ? 'enable' : 'disable' })
        });
        
        if (response.ok) {
          setRlsStatus({
            isEnabled: enable,
            lastChecked: new Date().toISOString()
          });
        } else {
          throw new Error('API call failed');
        }
      } catch (apiError) {
        console.error('API fallback also failed:', apiError);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const emergencyDisable = async () => {
    setIsEmergencyMode(true);
    try {
      await toggleRLS(false);
      console.log('🚨 EMERGENCY: RLS disabled');
    } catch (error) {
      console.error('Emergency disable failed:', error);
    } finally {
      setIsEmergencyMode(false);
    }
  };

  const getStatusIcon = () => {
    if (isLoading) return <RefreshCw className="h-4 w-4 animate-spin" />;
    if (rlsStatus.isEnabled) return <Lock className="h-4 w-4 text-green-600" />;
    return <Unlock className="h-4 w-4 text-red-600" />;
  };

  const getStatusColor = () => {
    if (rlsStatus.isEnabled) return 'bg-green-100 text-green-800 border-green-200';
    return 'bg-red-100 text-red-800 border-red-200';
  };

  return (
    <>
      {/* SUPER OBVIOUS TEST ELEMENT - Should be visible immediately */}
      <div style={{ 
        position: 'fixed', 
        top: '0', 
        left: '50%', 
        transform: 'translateX(-50%)',
        backgroundColor: 'red', 
        color: 'white', 
        padding: '15px', 
        zIndex: 10000,
        fontSize: '24px',
        fontWeight: 'bold',
        border: '3px solid yellow',
        borderRadius: '10px',
        textAlign: 'center',
        minWidth: '400px'
      }}>
        🚨 RLS TOGGLE COMPONENT IS RENDERING! 🚨
        <br />
        <span style={{ fontSize: '16px' }}>If you can see this, the component is working!</span>
      </div>

      {/* TEST ELEMENT - Should be visible */}
      <div style={{ 
        position: 'fixed', 
        top: '0', 
        left: '0', 
        backgroundColor: 'red', 
        color: 'white', 
        padding: '10px', 
        zIndex: 10000,
        fontSize: '20px',
        fontWeight: 'bold'
      }}>
        🚨 RLS TOGGLE COMPONENT IS RENDERING! 🚨
      </div>

      {/* Emergency Button - Top Right */}
      <div className="fixed top-4 right-4 z-[9999]">
        <Button
          onClick={emergencyDisable}
          disabled={isLoading || isEmergencyMode}
          className="bg-red-600 hover:bg-red-700 text-white font-bold px-4 py-2 rounded-lg shadow-lg border-2 border-red-500 text-sm"
          style={{ position: 'fixed', top: '1rem', right: '1rem', zIndex: 9999 }}
        >
          <AlertTriangle className="h-4 w-4 mr-2" />
          {isEmergencyMode ? 'DISABLING...' : 'EMERGENCY RLS DISABLE'}
        </Button>
      </div>

      {/* Red Banner - Top of Page */}
      <Alert className="mb-6 border-red-500 bg-red-50" style={{ borderWidth: '3px', backgroundColor: '#fef2f2' }}>
        <AlertCircle className="h-4 w-4 text-red-600" />
        <AlertDescription className="text-red-800 font-semibold text-lg">
          🔴 RLS Debug Tool - Current Status: {rlsStatus.isEnabled ? 'ENABLED' : 'DISABLED'}
          {rlsStatus.error && ` (Error: ${rlsStatus.error})`}
        </AlertDescription>
      </Alert>

      {/* Detailed RLS Card */}
      <Card className="mb-6 border-4 border-orange-300 bg-orange-50" style={{ borderWidth: '4px', backgroundColor: '#fff7ed' }}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-orange-800 text-xl">
            <Database className="h-6 w-6" />
            RLS Security Management
          </CardTitle>
          <CardDescription className="text-orange-700 text-base">
            Row Level Security controls access to database tables. Use with caution.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Current Status */}
          <div className="flex items-center justify-between p-3 bg-white rounded-lg border-2 border-orange-200">
            <div className="flex items-center gap-3">
              {getStatusIcon()}
              <div>
                <p className="font-medium text-lg">Current Status</p>
                <p className="text-sm text-gray-600">
                  Last checked: {new Date(rlsStatus.lastChecked).toLocaleTimeString()}
                </p>
              </div>
            </div>
            <Badge className={`${getStatusColor()} text-lg px-4 py-2`}>
              {rlsStatus.isEnabled ? 'ENABLED' : 'DISABLED'}
            </Badge>
          </div>

          {/* Toggle Controls */}
          <div className="flex items-center justify-between p-3 bg-white rounded-lg border-2 border-orange-200">
            <div className="flex items-center gap-3">
              <Switch
                checked={!rlsStatus.isEnabled}
                onCheckedChange={(checked) => toggleRLS(!checked)}
                disabled={isLoading}
              />
              <Label className="font-medium text-lg">
                {rlsStatus.isEnabled ? 'Disable RLS' : 'Enable RLS'}
              </Label>
            </div>
            <Button
              onClick={() => toggleRLS(!rlsStatus.isEnabled)}
              disabled={isLoading}
              variant={rlsStatus.isEnabled ? "destructive" : "default"}
              size="lg"
              className="px-6 py-3"
            >
              {isLoading ? (
                <RefreshCw className="h-5 w-5 animate-spin" />
              ) : rlsStatus.isEnabled ? (
                <>
                  <ShieldOff className="h-5 w-5 mr-2" />
                  Disable
                </>
              ) : (
                <>
                  <Shield className="h-5 w-5 mr-2" />
                  Enable
                </>
              )}
            </Button>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 gap-2">
            <Button
              onClick={() => toggleRLS(false)}
              disabled={isLoading}
              variant="outline"
              size="lg"
              className="border-red-300 text-red-700 hover:bg-red-50 py-3"
            >
              <XCircle className="h-4 w-4 mr-1" />
              Force Disable
            </Button>
            <Button
              onClick={() => toggleRLS(true)}
              disabled={isLoading}
              variant="outline"
              size="lg"
              className="border-green-300 text-green-700 hover:bg-green-50 py-3"
            >
              <CheckCircle className="h-4 w-4 mr-1" />
              Force Enable
            </Button>
          </div>

          {/* Refresh Button */}
          <Button
            onClick={checkRLSStatus}
            disabled={isLoading}
            variant="outline"
            size="lg"
            className="w-full py-3"
          >
            <RefreshCw className={`h-5 w-5 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh Status
          </Button>

          {/* Error Display */}
          {rlsStatus.error && (
            <Alert className="border-red-300 bg-red-50">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">
                Error: {rlsStatus.error}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </>
  );
}
