
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/AppSidebar';
import { Download, Database, Users, Settings, FileText, ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';

const ExportData = () => {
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
                <h1 className="text-2xl font-bold text-white">Export Data</h1>
                <p className="text-sm text-gray-300">Download system configurations and user data</p>
              </div>
            </div>
          </header>

          <main className="flex-1 p-6">
            <div className="max-w-4xl mx-auto space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="bg-white/5 backdrop-blur-sm border-white/10">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <Users className="w-5 h-5" />
                      User Data Export
                    </CardTitle>
                    <CardDescription className="text-gray-300">
                      Export all user profiles and authentication data
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Button 
                      className="w-full bg-blue-600 hover:bg-blue-700"
                      disabled
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Export Users (CSV)
                    </Button>
                    <Button 
                      variant="outline" 
                      className="w-full border-white/20 text-white hover:bg-white/10"
                      disabled
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Export Users (JSON)
                    </Button>
                  </CardContent>
                </Card>

                <Card className="bg-white/5 backdrop-blur-sm border-white/10">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <FileText className="w-5 h-5" />
                      Content Export
                    </CardTitle>
                    <CardDescription className="text-gray-300">
                      Export articles, strategies, and content data
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Button 
                      className="w-full bg-green-600 hover:bg-green-700"
                      disabled
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Export Articles
                    </Button>
                    <Button 
                      variant="outline" 
                      className="w-full border-white/20 text-white hover:bg-white/10"
                      disabled
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Export Strategies
                    </Button>
                  </CardContent>
                </Card>

                <Card className="bg-white/5 backdrop-blur-sm border-white/10">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <Settings className="w-5 h-5" />
                      System Configuration
                    </CardTitle>
                    <CardDescription className="text-gray-300">
                      Export system settings and configurations
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Button 
                      className="w-full bg-purple-600 hover:bg-purple-700"
                      disabled
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Export Settings
                    </Button>
                    <Button 
                      variant="outline" 
                      className="w-full border-white/20 text-white hover:bg-white/10"
                      disabled
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Export Integrations
                    </Button>
                  </CardContent>
                </Card>

                <Card className="bg-white/5 backdrop-blur-sm border-white/10">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <Database className="w-5 h-5" />
                      Database Backup
                    </CardTitle>
                    <CardDescription className="text-gray-300">
                      Create full database backup
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Button 
                      className="w-full bg-red-600 hover:bg-red-700"
                      disabled
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Full Database Backup
                    </Button>
                    <p className="text-xs text-gray-400">
                      Creates a complete backup of all database tables and data
                    </p>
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

export default ExportData;
