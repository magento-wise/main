
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import { Link, Globe, Zap, Database, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useState } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import WordPressPublisher from '@/components/wp-publisher/WordPressPublisher';

const Integrations = () => {
  const { user } = useAuth();
  const [resetting, setResetting] = useState(false);

  const resetWordPressConnection = async () => {
    if (!user) return;

    setResetting(true);
    try {
      const { error } = await supabase
        .from('customers')
        .update({
          wordpress_url: null,
          wordpress_username: null,
          wordpress_password: null,
          wordpress_default_category: null,
          publishing_mode: 'manual',
          automation_status: 'inactive',
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id);

      if (error) throw error;

      toast({
        title: "WordPress Connection Reset",
        description: "Your WordPress connection has been cleared. You can now connect to a new website.",
      });

      // Clear localStorage as well
      localStorage.removeItem('wp_publisher_credentials');

      // Refresh the page to reload data
      window.location.reload();

    } catch (error: any) {
      console.error('Error resetting WordPress connection:', error);
      toast({
        title: "Error resetting connection",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setResetting(false);
    }
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AppSidebar />
        
        <div className="flex-1 flex flex-col">
          <header className="h-16 border-b border-white/10 bg-slate-900/50 backdrop-blur-md flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-white hover:bg-white/10" />
              <div>
                <h1 className="text-2xl font-bold text-white">Integrations</h1>
                <p className="text-sm text-gray-300">Connect and manage your external services</p>
              </div>
            </div>
          </header>

          <main className="flex-1 p-6">
            <div className="grid grid-cols-1 gap-6">
              {/* WordPress Connection - Using Working Component */}
              <div className="space-y-6">
                <Card className="bg-white/5 backdrop-blur-md border-white/10">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center">
                      <Globe className="w-5 h-5 mr-2" />
                      WordPress Integration
                    </CardTitle>
                    <CardDescription className="text-gray-300">
                      Connect your WordPress site to publish articles automatically
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="bg-white rounded-lg p-1">
                      <WordPressPublisher />
                    </div>
                  </CardContent>
                </Card>

                {/* Reset WordPress Connection */}
                <Card className="bg-white/5 backdrop-blur-md border-white/10">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center">
                      <AlertTriangle className="w-5 h-5 mr-2 text-orange-400" />
                      Reset WordPress Connection
                    </CardTitle>
                    <CardDescription className="text-gray-300">
                      Clear your current WordPress connection to connect a different website
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Alert className="bg-red-500/10 border-red-500/20 mb-4">
                      <AlertTriangle className="h-4 w-4 text-red-400" />
                      <AlertDescription className="text-red-300">
                        <div className="font-semibold">⚠️ Warning: This action cannot be undone</div>
                        <div className="text-sm mt-1">
                          This will permanently remove your current WordPress website connection. 
                          You will need to reconfigure all WordPress settings and credentials.
                        </div>
                      </AlertDescription>
                    </Alert>
                    
                    <Button
                      onClick={resetWordPressConnection}
                      disabled={resetting}
                      variant="destructive"
                      className="bg-red-600 hover:bg-red-700"
                    >
                      {resetting ? 'Resetting...' : 'Reset WordPress Connection'}
                    </Button>
                  </CardContent>
                </Card>
              </div>

              {/* Other Integrations - Coming Soon */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="bg-white/5 backdrop-blur-md border-white/10">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center">
                      <Zap className="w-5 h-5 mr-2" />
                      Zapier Integration
                    </CardTitle>
                    <CardDescription className="text-gray-300">
                      Automate workflows with thousands of apps
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-gray-400">
                      Zapier integration coming soon
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white/5 backdrop-blur-md border-white/10">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center">
                      <Database className="w-5 h-5 mr-2" />
                      API Integrations
                    </CardTitle>
                    <CardDescription className="text-gray-300">
                      Connect with third-party APIs and services
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-gray-400">
                      API integrations coming soon
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white/5 backdrop-blur-md border-white/10">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center">
                      <Globe className="w-5 h-5 mr-2" />
                      Social Media
                    </CardTitle>
                    <CardDescription className="text-gray-300">
                      Connect your social media accounts
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-gray-400">
                      Social media integrations coming soon
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white/5 backdrop-blur-md border-white/10">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center">
                      <Link className="w-5 h-5 mr-2" />
                      Webhooks
                    </CardTitle>
                    <CardDescription className="text-gray-300">
                      Set up custom webhook integrations
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-gray-400">
                      Webhook integrations coming soon
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default Integrations;
