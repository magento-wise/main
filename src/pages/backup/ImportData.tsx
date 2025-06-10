
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/AppSidebar';
import { Upload, AlertTriangle, FileText, Database, ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';

const ImportData = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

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

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setSelectedFile(file || null);
  };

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
                <h1 className="text-2xl font-bold text-white">Import Data</h1>
                <p className="text-sm text-gray-300">Restore system from backup files</p>
              </div>
            </div>
          </header>

          <main className="flex-1 p-6">
            <div className="max-w-4xl mx-auto space-y-6">
              {/* Warning Card */}
              <Card className="bg-red-500/10 backdrop-blur-sm border-red-500/20">
                <CardHeader>
                  <CardTitle className="text-red-300 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5" />
                    Important Warning
                  </CardTitle>
                  <CardDescription className="text-red-200">
                    Importing data will overwrite existing data. This action cannot be undone. Please ensure you have a current backup before proceeding.
                  </CardDescription>
                </CardHeader>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="bg-white/5 backdrop-blur-sm border-white/10">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <FileText className="w-5 h-5" />
                      File Upload
                    </CardTitle>
                    <CardDescription className="text-gray-300">
                      Select a backup file to import
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="border-2 border-dashed border-white/20 rounded-lg p-6 text-center">
                      <input
                        type="file"
                        onChange={handleFileSelect}
                        accept=".json,.csv,.sql"
                        className="hidden"
                        id="backup-file"
                      />
                      <label htmlFor="backup-file" className="cursor-pointer">
                        <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                        <p className="text-gray-300">Click to select backup file</p>
                        <p className="text-xs text-gray-500 mt-1">Supports JSON, CSV, SQL files</p>
                      </label>
                    </div>
                    {selectedFile && (
                      <div className="text-white text-sm">
                        Selected: {selectedFile.name}
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card className="bg-white/5 backdrop-blur-sm border-white/10">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <Database className="w-5 h-5" />
                      Import Options
                    </CardTitle>
                    <CardDescription className="text-gray-300">
                      Choose what data to restore
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Button 
                      className="w-full bg-blue-600 hover:bg-blue-700"
                      disabled={!selectedFile}
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      Import User Data
                    </Button>
                    <Button 
                      variant="outline" 
                      className="w-full border-white/20 text-white hover:bg-white/10"
                      disabled={!selectedFile}
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      Import Content
                    </Button>
                    <Button 
                      variant="outline" 
                      className="w-full border-white/20 text-white hover:bg-white/10"
                      disabled={!selectedFile}
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      Import Settings
                    </Button>
                  </CardContent>
                </Card>
              </div>

              {/* Progress/Status Card */}
              <Card className="bg-white/5 backdrop-blur-sm border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">Import Status</CardTitle>
                  <CardDescription className="text-gray-300">
                    Track the progress of your data import
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-gray-400">
                    No import in progress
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

export default ImportData;
