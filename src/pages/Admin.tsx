import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { SecurityGuard } from '@/components/security/SecurityGuard';
import UserManagement from '@/components/admin/UserManagement';
import SettingsManagement from '@/components/admin/SettingsManagement';

const Admin = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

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
    <SecurityGuard allowedRoles={['owner']}>
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="container mx-auto px-6 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Admin Dashboard</h1>
            <p className="text-gray-300">Manage your platform, clients, and system configuration</p>
          </div>

          <div className="space-y-8">
            <UserManagement />
            <SettingsManagement />
          </div>
        </div>
      </div>
    </SecurityGuard>
  );
};

export default Admin;
