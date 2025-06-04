
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import SecurityGuard from '@/components/security/SecurityGuard';
import UserManagement from '@/components/admin/UserManagement';
import SettingsManagement from '@/components/admin/SettingsManagement';
import SupportTicketsManager from '@/components/admin/SupportTicketsManager';

const Admin = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <SecurityGuard requireOwner={true}>
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="container mx-auto px-6 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Admin Dashboard</h1>
            <p className="text-gray-300">Manage your platform, clients, and system configuration</p>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-4 bg-white/10">
              <TabsTrigger value="overview" className="text-white data-[state=active]:bg-purple-600">
                Overview
              </TabsTrigger>
              <TabsTrigger value="users" className="text-white data-[state=active]:bg-purple-600">
                User Management
              </TabsTrigger>
              <TabsTrigger value="support" className="text-white data-[state=active]:bg-purple-600">
                Support Tickets
              </TabsTrigger>
              <TabsTrigger value="settings" className="text-white data-[state=active]:bg-purple-600">
                System Settings
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="mt-6">
              <div className="space-y-8">
                <UserManagement />
              </div>
            </TabsContent>

            <TabsContent value="users" className="mt-6">
              <UserManagement />
            </TabsContent>

            <TabsContent value="support" className="mt-6">
              <SupportTicketsManager />
            </TabsContent>

            <TabsContent value="settings" className="mt-6">
              <SettingsManagement />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </SecurityGuard>
  );
};

export default Admin;
