
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Navigate } from 'react-router-dom';
import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Bell, Settings, Users, DollarSign, Activity, AlertTriangle, Shield } from 'lucide-react';
import DashboardOverview from '@/components/admin/DashboardOverview';
import ClientManagement from '@/components/admin/ClientManagement';
import ActivepiecesManagement from '@/components/admin/ActivepiecesManagement';
import RevenueManagement from '@/components/admin/RevenueManagement';
import SystemAnalytics from '@/components/admin/SystemAnalytics';
import SystemConfiguration from '@/components/admin/SystemConfiguration';
import NotificationCenter from '@/components/admin/NotificationCenter';
import SystemControls from '@/components/admin/SystemControls';
import { Badge } from '@/components/ui/badge';

const Admin = () => {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [notifications] = useState(3); // Mock notification count

  // Check if user is an owner
  const { data: ownerConfig, isLoading: ownerLoading, error: ownerError } = useQuery({
    queryKey: ['ownerConfig', user?.id],
    queryFn: async () => {
      if (!user) return null;
      console.log('Checking owner config for user:', user.id);
      
      const { data, error } = await supabase
        .from('owner_config')
        .select('*')
        .eq('owner_user_id', user.id)
        .maybeSingle();
      
      if (error) {
        console.error('Error checking owner config:', error);
        throw error;
      }
      
      console.log('Owner config result:', data);
      return data;
    },
    enabled: !!user,
    retry: 1
  });

  // Show loading state
  if (loading || ownerLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white">Loading admin panel...</div>
      </div>
    );
  }

  // Redirect if not authenticated
  if (!user) {
    console.log('No user found, redirecting to auth');
    return <Navigate to="/auth" replace />;
  }

  // Show error if there was an error checking owner status
  if (ownerError) {
    console.error('Owner check error:', ownerError);
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-center">
          <p className="mb-4">Error checking admin access</p>
          <Button onClick={() => window.location.reload()}>Retry</Button>
        </div>
      </div>
    );
  }

  // Redirect if not an owner - but wait for the query to complete
  if (!ownerLoading && !ownerConfig) {
    console.log('User is not an owner, redirecting to home');
    return <Navigate to="/" replace />;
  }

  // Don't render until we have confirmed owner status
  if (!ownerConfig) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white">Verifying admin access...</div>
      </div>
    );
  }

  const handleEmergencyStop = () => {
    console.log('Emergency stop triggered');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Enhanced Header with System Status */}
      <div className="border-b border-white/10 bg-black/20 backdrop-blur-md">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div>
                <h1 className="text-2xl font-bold text-white">🔐 Owner Dashboard</h1>
                <p className="text-slate-300">Complete system control and management</p>
              </div>
              
              {/* System Status Indicators */}
              <div className="hidden md:flex items-center space-x-2">
                <Badge className="bg-green-500/20 text-green-400">
                  <div className="w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse"></div>
                  All Systems Operational
                </Badge>
                <Badge className="bg-blue-500/20 text-blue-400">
                  47 Active Clients
                </Badge>
              </div>
            </div>
            
            {/* Enhanced Quick Actions Toolbar */}
            <div className="flex items-center space-x-4">
              {/* Emergency Controls */}
              <Button
                onClick={handleEmergencyStop}
                className="bg-red-600 hover:bg-red-700 text-white"
                size="sm"
              >
                🔴 EMERGENCY STOP
              </Button>
              
              {/* System Controls */}
              <Button variant="outline" size="sm" className="bg-yellow-500/20 border-yellow-500/20 text-yellow-400">
                <Settings className="w-4 h-4 mr-1" />
                Maintenance
              </Button>
              
              {/* Notifications */}
              <Button variant="outline" size="sm" className="relative">
                <Bell className="w-4 h-4" />
                {notifications > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {notifications}
                  </span>
                )}
              </Button>
              
              {/* Profile */}
              <Button variant="outline" size="sm" className="bg-white/10 border-white/20 text-white">
                <Shield className="w-4 h-4 mr-2" />
                Owner
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-8 bg-white/10 backdrop-blur-md">
            <TabsTrigger value="dashboard" className="data-[state=active]:bg-white/20">
              🏠 Overview
            </TabsTrigger>
            <TabsTrigger value="clients" className="data-[state=active]:bg-white/20">
              👥 Clients
            </TabsTrigger>
            <TabsTrigger value="flows" className="data-[state=active]:bg-white/20">
              🔧 Flows
            </TabsTrigger>
            <TabsTrigger value="revenue" className="data-[state=active]:bg-white/20">
              💰 Revenue
            </TabsTrigger>
            <TabsTrigger value="analytics" className="data-[state=active]:bg-white/20">
              📊 Analytics
            </TabsTrigger>
            <TabsTrigger value="controls" className="data-[state=active]:bg-white/20">
              🔴 Controls
            </TabsTrigger>
            <TabsTrigger value="settings" className="data-[state=active]:bg-white/20">
              ⚙️ Settings
            </TabsTrigger>
            <TabsTrigger value="notifications" className="data-[state=active]:bg-white/20">
              🔔 Alerts
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-6">
            <DashboardOverview />
          </TabsContent>

          <TabsContent value="clients" className="space-y-6">
            <ClientManagement />
          </TabsContent>

          <TabsContent value="flows" className="space-y-6">
            <ActivepiecesManagement />
          </TabsContent>

          <TabsContent value="revenue" className="space-y-6">
            <RevenueManagement />
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <SystemAnalytics />
          </TabsContent>

          <TabsContent value="controls" className="space-y-6">
            <SystemControls />
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <SystemConfiguration />
          </TabsContent>

          <TabsContent value="notifications" className="space-y-6">
            <NotificationCenter />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Admin;
