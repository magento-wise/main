
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/AppSidebar';
import { Shield, Key, Lock, UserCheck, Download, Upload, ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';

const SecurityBackup = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && (!user || user.email !== 'yacov@ygl.co.il')) {
      navigate('/dashboard');
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (!user || user.email !== 'yacov@ygl.co.il') {
    return null;
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AppSidebar />
        
        <div className="flex-1 flex flex-col">
          <header className="h-16 border-b border-white/10 bg-slate-900/50 backdrop-blur-md flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-white hover:bg-white/10" />
              <Button
                variant="ghost"
                onClick={() => navigate('/backup')}
                className="text-white hover:bg-white/10"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Backup
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-white">Security Backup</h1>
                <p className="text-sm text-gray-300">Backup and restore security configurations</p>
              </div>
            </div>
          </header>

          <main className="flex-1 p-6">
            <div className="max-w-4xl mx-auto space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="bg-white/5 backdrop-blur-sm border-white/10">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <UserCheck className="w-5 h-5" />
                      User Permissions
                    </CardTitle>
                    <CardDescription className="text-gray-300">
                      Backup user roles and permissions
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Button 
                      className="w-full bg-blue-600 hover:bg-blue-700"
                      disabled
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Export Permissions
                    </Button>
                    <Button 
                      variant="outline" 
                      className="w-full border-white/20 text-white hover:bg-white/10"
                      disabled
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      Import Permissions
                    </Button>
                  </CardContent>
                </Card>

                <Card className="bg-white/5 backdrop-blur-sm border-white/10">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <Key className="w-5 h-5" />
                      API Keys & Secrets
                    </CardTitle>
                    <CardDescription className="text-gray-300">
                      Manage API keys and secrets backup
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Button 
                      className="w-full bg-amber-600 hover:bg-amber-700"
                      disabled
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Export Keys (Encrypted)
                    </Button>
                    <Button 
                      variant="outline" 
                      className="w-full border-white/20 text-white hover:bg-white/10"
                      disabled
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      Import Keys
                    </Button>
                  </CardContent>
                </Card>

                <Card className="bg-white/5 backdrop-blur-sm border-white/10">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <Lock className="w-5 h-5" />
                      Security Policies
                    </CardTitle>
                    <CardDescription className="text-gray-300">
                      Backup security policies and rules
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Button 
                      className="w-full bg-red-600 hover:bg-red-700"
                      disabled
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Export RLS Policies
                    </Button>
                    <Button 
                      variant="outline" 
                      className="w-full border-white/20 text-white hover:bg-white/10"
                      disabled
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      Import Policies
                    </Button>
                  </CardContent>
                </Card>

                <Card className="bg-white/5 backdrop-blur-sm border-white/10">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <Shield className="w-5 h-5" />
                      Complete Security Backup
                    </CardTitle>
                    <CardDescription className="text-gray-300">
                      Full security configuration backup
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Button 
                      className="w-full bg-purple-600 hover:bg-purple-700"
                      disabled
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Full Security Backup
                    </Button>
                    <p className="text-xs text-gray-400">
                      Creates a complete backup of all security configurations
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Security Status */}
              <Card className="bg-white/5 backdrop-blur-sm border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">Security Status</CardTitle>
                  <CardDescription className="text-gray-300">
                    Current security configuration overview
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div className="text-center p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                      <div className="text-green-300 font-medium">RLS Policies</div>
                      <div className="text-green-400">Active</div>
                    </div>
                    <div className="text-center p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                      <div className="text-blue-300 font-medium">API Security</div>
                      <div className="text-blue-400">Configured</div>
                    </div>
                    <div className="text-center p-4 bg-purple-500/10 border border-purple-500/20 rounded-lg">
                      <div className="text-purple-300 font-medium">User Auth</div>
                      <div className="text-purple-400">Enabled</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default SecurityBackup;
