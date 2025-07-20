import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { 
  RefreshCw, 
  Download, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Loader2,
  Archive,
  Database,
  Code,
  Settings,
  MessageSquare,
  AlertCircle
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface BackupOptions {
  includeSchema: boolean;
  includeData: boolean;
  includeTriggers: boolean;
  includePrompts: boolean;
  includeApiConfig: boolean;
}

interface BackupRecord {
  id: string;
  created_at: string;
  backup_name: string;
  includes_schema: boolean;
  includes_data: boolean;
  includes_triggers: boolean;
  includes_prompts: boolean;
  includes_api_config: boolean;
  backup_size: number | null;
  file_url: string | null;
  status: string;
  error_message: string | null;
  download_expires_at: string | null;
}

const SystemBackup = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [backups, setBackups] = useState<BackupRecord[]>([]);
  const [fetchingBackups, setFetchingBackups] = useState(true);
  
  const [options, setOptions] = useState<BackupOptions>({
    includeSchema: true,
    includeData: true,
    includeTriggers: true,
    includePrompts: true,
    includeApiConfig: true
  });

  // Check authorization
  useEffect(() => {
    if (!authLoading && (!user || user.email !== 'yacov@ygl.co.il')) {
      navigate('/dashboard');
    }
  }, [user, authLoading, navigate]);

  // Fetch backup history
  const fetchBackups = async () => {
    if (!user) return;
    
    try {
      setFetchingBackups(true);
      const { data, error } = await supabase
        .from('backups')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setBackups(data || []);
    } catch (error) {
      console.error('Error fetching backups:', error);
      toast({
        title: "Error",
        description: "Failed to fetch backup history",
        variant: "destructive",
      });
    } finally {
      setFetchingBackups(false);
    }
  };

  useEffect(() => {
    fetchBackups();
  }, [user]);

  // Auto-refresh backups every 5 seconds when there are processing backups
  useEffect(() => {
    const hasProcessing = backups.some(backup => 
      backup.status === 'pending' || backup.status === 'processing'
    );

    if (!hasProcessing) return;

    const interval = setInterval(fetchBackups, 5000);
    return () => clearInterval(interval);
  }, [backups]);

  const handleCreateBackup = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('create-system-backup', {
        body: { options }
      });

      if (error) throw error;

      if (data?.success) {
        toast({
          title: "✅ Backup Started",
          description: "Your system backup is being generated. You'll see it in the history below.",
        });
        
        // Refresh backup list immediately
        setTimeout(fetchBackups, 1000);
      } else {
        throw new Error(data?.error || 'Unknown error');
      }
    } catch (error) {
      console.error('Error creating backup:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to create backup",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return 'Unknown';
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'processing':
        return <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />;
      default:
        return <Clock className="w-4 h-4 text-yellow-500" />;
    }
  };

  const getIncludesText = (backup: BackupRecord) => {
    const includes = [];
    if (backup.includes_schema) includes.push('Schema');
    if (backup.includes_data) includes.push('Data');
    if (backup.includes_triggers) includes.push('Functions');
    if (backup.includes_prompts) includes.push('Prompts');
    if (backup.includes_api_config) includes.push('API Config');
    return includes.join(' + ');
  };

  if (authLoading) {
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
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <Card className="bg-white/5 backdrop-blur-sm border-white/10">
          <CardHeader>
            <CardTitle className="text-white text-3xl flex items-center gap-3">
              <Archive className="w-8 h-8 text-blue-400" />
              Backup Your System Safely
            </CardTitle>
            <CardDescription className="text-gray-300 text-lg">
              Click the button below to generate a full snapshot of your current system state. This includes:
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="flex items-center gap-2 text-gray-300">
                <Database className="w-4 h-4 text-blue-400" />
                All Supabase tables & schemas
              </div>
              <div className="flex items-center gap-2 text-gray-300">
                <Code className="w-4 h-4 text-green-400" />
                Trigger & function definitions
              </div>
              <div className="flex items-center gap-2 text-gray-300">
                <Archive className="w-4 h-4 text-purple-400" />
                Table data (JSON format)
              </div>
              <div className="flex items-center gap-2 text-gray-300">
                <Settings className="w-4 h-4 text-orange-400" />
                Authentication rules & policies
              </div>
              <div className="flex items-center gap-2 text-gray-300">
                <MessageSquare className="w-4 h-4 text-pink-400" />
                Prompt Center definitions
              </div>
              <div className="flex items-center gap-2 text-gray-300">
                <Settings className="w-4 h-4 text-cyan-400" />
                App-level configuration metadata
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Backup Options */}
        <Card className="bg-white/5 backdrop-blur-sm border-white/10">
          <CardHeader>
            <CardTitle className="text-white text-xl">⚙️ Backup Options</CardTitle>
            <CardDescription className="text-gray-300">
              Customize what to include in your backup
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="flex items-center space-x-2">
                <Switch
                  id="include-data"
                  checked={options.includeData}
                  onCheckedChange={(checked) => setOptions(prev => ({ ...prev, includeData: checked }))}
                />
                <Label htmlFor="include-data" className="text-white font-medium">
                  Include Data Rows
                </Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Switch
                  id="include-schema"
                  checked={options.includeSchema}
                  onCheckedChange={(checked) => setOptions(prev => ({ ...prev, includeSchema: checked }))}
                />
                <Label htmlFor="include-schema" className="text-white font-medium">
                  Include Schema
                </Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Switch
                  id="include-triggers"
                  checked={options.includeTriggers}
                  onCheckedChange={(checked) => setOptions(prev => ({ ...prev, includeTriggers: checked }))}
                />
                <Label htmlFor="include-triggers" className="text-white font-medium">
                  Include Triggers & Functions
                </Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Switch
                  id="include-api"
                  checked={options.includeApiConfig}
                  onCheckedChange={(checked) => setOptions(prev => ({ ...prev, includeApiConfig: checked }))}
                />
                <Label htmlFor="include-api" className="text-white font-medium">
                  Include API Config & Rules
                </Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Switch
                  id="include-prompts"
                  checked={options.includePrompts}
                  onCheckedChange={(checked) => setOptions(prev => ({ ...prev, includePrompts: checked }))}
                />
                <Label htmlFor="include-prompts" className="text-white font-medium">
                  Include Prompt Center Definitions
                </Label>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Main Action */}
        <Card className="bg-white/5 backdrop-blur-sm border-white/10">
          <CardContent className="p-6">
            <Button 
              onClick={handleCreateBackup}
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white text-lg px-8 py-4 h-auto"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Preparing backup...
                </>
              ) : (
                <>
                  <RefreshCw className="w-5 h-5 mr-2" />
                  🔁 Generate Full Backup Now
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Backup History */}
        <Card className="bg-white/5 backdrop-blur-sm border-white/10">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-white text-xl">🕘 Backup History</CardTitle>
              <CardDescription className="text-gray-300">
                Recent system backups and their download links
              </CardDescription>
            </div>
            <Button
              variant="outline"
              onClick={fetchBackups}
              disabled={fetchingBackups}
              className="border-white/20 text-white hover:bg-white/10"
            >
              {fetchingBackups ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
            </Button>
          </CardHeader>
          <CardContent>
            {backups.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <Archive className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No backups created yet. Generate your first backup above!</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-white">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="text-left py-3 px-2">Status</th>
                      <th className="text-left py-3 px-2">Date Created</th>
                      <th className="text-left py-3 px-2">Size</th>
                      <th className="text-left py-3 px-2">Includes</th>
                      <th className="text-left py-3 px-2">Download</th>
                    </tr>
                  </thead>
                  <tbody>
                    {backups.map((backup) => (
                      <tr key={backup.id} className="border-b border-white/5 hover:bg-white/5">
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-2">
                            {getStatusIcon(backup.status)}
                            <Badge 
                              variant={backup.status === 'completed' ? 'default' : 
                                     backup.status === 'failed' ? 'destructive' : 'secondary'}
                              className="text-xs"
                            >
                              {backup.status}
                            </Badge>
                          </div>
                          {backup.error_message && (
                            <div className="flex items-center gap-1 mt-1 text-red-400 text-xs">
                              <AlertCircle className="w-3 h-3" />
                              {backup.error_message}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-2 text-gray-300">
                          {new Date(backup.created_at).toLocaleString()}
                        </td>
                        <td className="py-3 px-2 text-gray-300">
                          {formatFileSize(backup.backup_size)}
                        </td>
                        <td className="py-3 px-2 text-gray-300 text-sm">
                          {getIncludesText(backup)}
                        </td>
                        <td className="py-3 px-2">
                          {backup.status === 'completed' && backup.file_url ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => window.open(backup.file_url!, '_blank')}
                              className="border-blue-400/50 text-blue-300 hover:bg-blue-500/20"
                            >
                              <Download className="w-4 h-4 mr-1" />
                              Download
                            </Button>
                          ) : backup.status === 'processing' || backup.status === 'pending' ? (
                            <span className="text-yellow-400 text-sm">Processing...</span>
                          ) : (
                            <span className="text-gray-500 text-sm">Unavailable</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SystemBackup;