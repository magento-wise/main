
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/AppSidebar';
import { Settings as SettingsIcon, User, Bell, Shield, Palette, Zap } from 'lucide-react';
import ChangePassword from '@/components/settings/ChangePassword';
import IntegrationsSection from '@/components/settings/IntegrationsSection';

const Settings = () => {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AppSidebar />
        
        <div className="flex-1 flex flex-col">
          <header className="h-16 border-b border-white/10 bg-slate-900/50 backdrop-blur-md flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-white hover:bg-white/10" />
              <div>
                <h1 className="text-2xl font-bold text-white">Settings</h1>
                <p className="text-sm text-gray-300">Manage your account and application preferences</p>
              </div>
            </div>
          </header>

          <main className="flex-1 p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardHeader>
                  <CardTitle className="text-white flex items-center">
                    <User className="w-5 h-5 mr-2" />
                    Profile Settings
                  </CardTitle>
                  <CardDescription className="text-gray-300">
                    Manage your personal information and account details
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-gray-400">
                    Profile management interface coming soon
                  </div>
                </CardContent>
              </Card>

              <ChangePassword />

              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardHeader>
                  <CardTitle className="text-white flex items-center">
                    <Bell className="w-5 h-5 mr-2" />
                    Notifications
                  </CardTitle>
                  <CardDescription className="text-gray-300">
                    Configure how you receive notifications
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-gray-400">
                    Notification preferences coming soon
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardHeader>
                  <CardTitle className="text-white flex items-center">
                    <Shield className="w-5 h-5 mr-2" />
                    Privacy & Security
                  </CardTitle>
                  <CardDescription className="text-gray-300">
                    Manage your privacy settings and security preferences
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-gray-400">
                    Security settings coming soon
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardHeader>
                  <CardTitle className="text-white flex items-center">
                    <Palette className="w-5 h-5 mr-2" />
                    Appearance
                  </CardTitle>
                  <CardDescription className="text-gray-300">
                    Customize the look and feel of your dashboard
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-gray-400">
                    Theme and appearance options coming soon
                  </div>
                </CardContent>
              </Card>

              <IntegrationsSection />
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default Settings;
