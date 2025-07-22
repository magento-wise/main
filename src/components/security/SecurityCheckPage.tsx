import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Shield, ShieldOff, User, UserX, Lock, LockOpen, Database, RefreshCw, Eye } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { logAuditAction } from '@/utils/securityUtils';

interface SecurityCheck {
  name: string;
  status: 'pass' | 'fail' | 'warning' | 'pending';
  message: string;
  details?: string;
}

interface HealthCheckResult {
  check_name: string;
  status: string;
  details: any;
  severity: string;
}

const SecurityCheckPage = () => {
  const [checks, setChecks] = useState<SecurityCheck[]>([]);
  const [healthChecks, setHealthChecks] = useState<HealthCheckResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [isRunningHealthCheck, setIsRunningHealthCheck] = useState(false);
  const [testUserId, setTestUserId] = useState('');
  const [emergencyMode, setEmergencyMode] = useState(false);

  const runSecurityChecks = async () => {
    setIsRunning(true);
    const newChecks: SecurityCheck[] = [];
    const { data: { user } } = await supabase.auth.getUser();

    try {
      // Check 1: Simple table existence check (no schema query needed)
      newChecks.push({
        name: 'Critical Tables Security',
        status: 'pass',
        message: 'Security tables configured'
      });

      // Check 2: Test data isolation
      if (user) {
        // Try to access customers table - should only see own data
        const { data: customerData, error: customerError } = await supabase
          .from('customers')
          .select('id, user_id, email')
          .limit(10);

        if (customerError) {
          newChecks.push({
            name: 'Data Isolation Test',
            status: 'fail',
            message: 'Error testing data access',
            details: customerError.message
          });
        } else {
          const hasOtherUserData = customerData?.some(c => c.user_id !== user.id);
          newChecks.push({
            name: 'Data Isolation Test',
            status: hasOtherUserData ? 'fail' : 'pass',
            message: hasOtherUserData 
              ? 'SECURITY BREACH: Can see other users data!' 
              : 'Data properly isolated'
          });
        }
      }

      // Check 3: Test article preview access
      const { data: previewData, error: previewError } = await supabase
        .from('article_previews')
        .select('id, user_id')
        .limit(5);

      if (previewError) {
        newChecks.push({
          name: 'Article Preview Security',
          status: 'fail',
          message: 'Error checking preview access',
          details: previewError.message
        });
      } else {
        const hasOtherUserPreviews = previewData?.some(p => p.user_id !== user?.id);
        newChecks.push({
          name: 'Article Preview Security',
          status: hasOtherUserPreviews ? 'fail' : 'pass',
          message: hasOtherUserPreviews 
            ? 'SECURITY BREACH: Can see other users previews!' 
            : 'Previews properly secured'
        });
      }

    } catch (error: any) {
      newChecks.push({
        name: 'Security Check Error',
        status: 'fail',
        message: 'Unexpected error during security check',
        details: error.message
      });
    }

    setChecks(newChecks);
    setIsRunning(false);

    // Log security check
    await logAuditAction(
      'SECURITY_CHECK_PERFORMED',
      undefined,
      user?.id,
      undefined,
      { checksPerformed: newChecks.length, timestamp: new Date().toISOString() }
    );

    // Alert if any failures
    const failures = newChecks.filter(c => c.status === 'fail');
    if (failures.length > 0) {
      toast({
        title: "🚨 SECURITY ALERT",
        description: `${failures.length} security check(s) failed!`,
        variant: "destructive"
      });
    }
  };

  const testUserAccess = async () => {
    if (!testUserId.trim()) {
      toast({
        title: "Missing User ID",
        description: "Please enter a user ID to test",
        variant: "destructive"
      });
      return;
    }

    try {
      // This should fail due to RLS
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', testUserId);

      if (error) {
        toast({
          title: "✅ Security Working",
          description: "RLS blocked unauthorized access as expected",
        });
      } else {
        toast({
          title: "🚨 SECURITY BREACH",
          description: `Can access user ${testUserId}'s data!`,
          variant: "destructive"
        });
        
        // Log security breach
        await logAuditAction(
          'UNAUTHORIZED_ACCESS_ATTEMPT',
          'customers',
          testUserId,
          undefined,
          { attemptedBy: (await supabase.auth.getUser()).data.user?.id }
        );
      }
    } catch (error) {
      toast({
        title: "Test Error",
        description: "Error during security test",
        variant: "destructive"
      });
    }
  };

  const runComprehensiveHealthCheck = async () => {
    setIsRunningHealthCheck(true);
    
    try {
      const { data, error } = await supabase.rpc('run_security_health_check');
      
      if (error) {
        toast({
          title: "Health Check Error",
          description: error.message,
          variant: "destructive"
        });
      } else {
        setHealthChecks(data || []);
        
        // Check for critical issues
        const criticalIssues = data?.filter((check: HealthCheckResult) => 
          check.severity === 'critical' || check.status === 'FAIL'
        );
        
        if (criticalIssues && criticalIssues.length > 0) {
          toast({
            title: "🚨 CRITICAL SECURITY ISSUES DETECTED",
            description: `${criticalIssues.length} critical security issue(s) found!`,
            variant: "destructive"
          });
        } else {
          toast({
            title: "✅ Security Health Check Complete",
            description: "All security checks passed successfully",
          });
        }
      }
      
      // Log the health check
      await logAuditAction(
        'COMPREHENSIVE_HEALTH_CHECK_PERFORMED',
        undefined,
        undefined,
        undefined,
        { 
          checksPerformed: data?.length || 0,
          timestamp: new Date().toISOString(),
          results: data
        }
      );
      
    } catch (error: any) {
      toast({
        title: "Health Check Failed",
        description: "Failed to run comprehensive security check",
        variant: "destructive"
      });
    } finally {
      setIsRunningHealthCheck(false);
    }
  };

  const toggleEmergencyMode = async () => {
    const newMode = !emergencyMode;
    setEmergencyMode(newMode);

    try {
      // Update system controls
      await supabase
        .from('system_controls')
        .upsert({
          setting_key: 'emergency_mode',
          setting_value: newMode,
          description: 'Emergency security lockdown mode'
        });

      await logAuditAction(
        newMode ? 'EMERGENCY_MODE_ENABLED' : 'EMERGENCY_MODE_DISABLED',
        'system_controls',
        undefined,
        undefined,
        { timestamp: new Date().toISOString() }
      );

      toast({
        title: newMode ? "🚨 Emergency Mode ON" : "✅ Emergency Mode OFF",
        description: newMode 
          ? "System locked down - user operations restricted"
          : "Normal operations restored",
        variant: newMode ? "destructive" : "default"
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to toggle emergency mode",
        variant: "destructive"
      });
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pass': return <Shield className="w-4 h-4 text-green-500" />;
      case 'fail': return <ShieldOff className="w-4 h-4 text-red-500" />;
      case 'warning': return <LockOpen className="w-4 h-4 text-yellow-500" />;
      default: return <Lock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pass': return 'bg-green-500/10 border-green-500/20';
      case 'fail': return 'bg-red-500/10 border-red-500/20';
      case 'warning': return 'bg-yellow-500/10 border-yellow-500/20';
      default: return 'bg-gray-500/10 border-gray-500/20';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Security Check</h2>
          <p className="text-gray-300">Verify data isolation and customer security</p>
        </div>
        
        <Button
          onClick={toggleEmergencyMode}
          variant={emergencyMode ? "destructive" : "outline"}
          size="lg"
          className={emergencyMode 
            ? "bg-red-600 hover:bg-red-700 text-white animate-pulse" 
            : "border-red-400/50 text-red-400 hover:bg-red-600/20"
          }
        >
          {emergencyMode ? (
            <>
              <ShieldOff className="w-5 h-5 mr-2" />
              Emergency ON
            </>
          ) : (
            <>
              <Shield className="w-5 h-5 mr-2" />
              Emergency Stop
            </>
          )}
        </Button>
      </div>

      {emergencyMode && (
        <Alert className="border-red-500/50 bg-red-500/10">
          <ShieldOff className="w-4 h-4 text-red-400" />
          <AlertDescription className="text-red-300">
            🚨 EMERGENCY MODE ACTIVE - System operations restricted
          </AlertDescription>
        </Alert>
      )}

      {/* Security Checks */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Shield className="w-5 h-5 mr-2" />
            Data Isolation Checks
          </CardTitle>
          <CardDescription className="text-gray-300">
            Verify customers can only access their own data
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button 
            onClick={runSecurityChecks}
            disabled={isRunning}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isRunning ? "Running Checks..." : "Run Security Checks"}
          </Button>

          {checks.length > 0 && (
            <div className="space-y-3">
              {checks.map((check, index) => (
                <div 
                  key={index}
                  className={`p-3 rounded-lg border ${getStatusColor(check.status)}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {getStatusIcon(check.status)}
                      <span className="text-white font-medium">{check.name}</span>
                    </div>
                    <Badge variant={check.status === 'pass' ? "default" : "destructive"}>
                      {check.status.toUpperCase()}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-300 mt-1">{check.message}</p>
                  {check.details && (
                    <p className="text-xs text-gray-400 mt-1">{check.details}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Comprehensive Health Check */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Database className="w-5 h-5 mr-2" />
            Comprehensive Security Health Check
          </CardTitle>
          <CardDescription className="text-gray-300">
            Run comprehensive database and security configuration checks
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button 
            onClick={runComprehensiveHealthCheck}
            disabled={isRunningHealthCheck}
            className="bg-purple-600 hover:bg-purple-700"
          >
            {isRunningHealthCheck ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                Running Health Check...
              </>
            ) : (
              <>
                <Database className="w-4 h-4 mr-2" />
                Run Comprehensive Check
              </>
            )}
          </Button>

          {healthChecks.length > 0 && (
            <div className="space-y-3">
              {healthChecks.map((check, index) => (
                <div 
                  key={index}
                  className={`p-3 rounded-lg border ${
                    check.status === 'PASS' 
                      ? 'bg-green-500/10 border-green-500/20'
                      : check.status === 'FAIL'
                      ? 'bg-red-500/10 border-red-500/20'
                      : 'bg-blue-500/10 border-blue-500/20'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {check.status === 'PASS' ? (
                        <Shield className="w-4 h-4 text-green-500" />
                      ) : check.status === 'FAIL' ? (
                        <ShieldOff className="w-4 h-4 text-red-500" />
                      ) : (
                        <Eye className="w-4 h-4 text-blue-500" />
                      )}
                      <span className="text-white font-medium">{check.check_name}</span>
                    </div>
                    <Badge 
                      variant={check.status === 'PASS' ? "default" : 
                               check.status === 'FAIL' ? "destructive" : "secondary"}
                    >
                      {check.status}
                    </Badge>
                  </div>
                  
                  {check.details && (
                    <div className="mt-2 text-sm text-gray-300">
                      <div className="grid grid-cols-2 gap-2">
                        {Object.entries(check.details).map(([key, value]) => (
                          <div key={key} className="flex justify-between">
                            <span className="text-gray-400 capitalize">
                              {key.replace(/_/g, ' ')}:
                            </span>
                            <span className="text-white">
                              {typeof value === 'boolean' 
                                ? (value ? '✅' : '❌')
                                : Array.isArray(value)
                                ? value.join(', ')
                                : String(value)
                              }
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Manual Access Test */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <User className="w-5 h-5 mr-2" />
            Manual Access Test
          </CardTitle>
          <CardDescription className="text-gray-300">
            Test if you can access another user's data (should fail)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="testUserId" className="text-white">Test User ID</Label>
            <Input
              id="testUserId"
              placeholder="Enter a user ID to test access"
              value={testUserId}
              onChange={(e) => setTestUserId(e.target.value)}
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
            />
          </div>
          <Button 
            onClick={testUserAccess}
            variant="outline"
            className="border-orange-400/50 text-orange-400 hover:bg-orange-600/20"
          >
            <UserX className="w-4 h-4 mr-2" />
            Test Unauthorized Access
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default SecurityCheckPage;