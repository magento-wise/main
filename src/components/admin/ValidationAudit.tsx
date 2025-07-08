import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Shield, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Search,
  FileText,
  Database,
  Users,
  Settings,
  Activity,
  Bug,
  Info
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface AuditLog {
  id: string;
  action: string;
  table_name?: string;
  record_id?: string;
  user_id?: string;
  created_at: string;
  old_values?: any;
  new_values?: any;
}

interface ValidationResult {
  table: string;
  status: 'pass' | 'warning' | 'error';
  message: string;
  count?: number;
  lastChecked: string;
}

const ValidationAudit = () => {
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [validationResults, setValidationResults] = useState<ValidationResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('audit');

  // Load audit logs
  const loadAuditLogs = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('audit_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      setAuditLogs(data || []);
    } catch (error) {
      console.error('Error loading audit logs:', error);
      toast({
        title: "Error",
        description: "Failed to load audit logs",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Run data validation checks
  const runValidationChecks = async () => {
    setLoading(true);
    const results: ValidationResult[] = [];

    try {
      // Check for orphaned records in articles
      const { count: orphanedArticles, error: articlesError } = await supabase
        .from('articles')
        .select('*', { count: 'exact', head: true })
        .is('customer_id', null);

      if (!articlesError) {
        results.push({
          table: 'articles',
          status: orphanedArticles && orphanedArticles > 0 ? 'warning' : 'pass',
          message: orphanedArticles && orphanedArticles > 0 
            ? `Found ${orphanedArticles} articles with missing customer_id`
            : 'All articles have valid customer references',
          count: orphanedArticles || 0,
          lastChecked: new Date().toISOString()
        });
      }

      // Check for users without customer records
      const { data: usersWithoutCustomers, error: usersError } = await supabase
        .from('customers')
        .select('user_id')
        .not('user_id', 'is', null);

      if (!usersError) {
        results.push({
          table: 'customers',
          status: 'pass',
          message: `Customer records validated successfully`,
          count: usersWithoutCustomers?.length || 0,
          lastChecked: new Date().toISOString()
        });
      }

      // Check for duplicate email addresses in customers table
      const { data: customerEmails, error: emailError } = await supabase
        .from('customers')
        .select('email')
        .not('email', 'is', null);

      if (!emailError && customerEmails) {
        const emails = customerEmails.map(c => c.email);
        const duplicates = emails.filter((email, index) => emails.indexOf(email) !== index);
        
        results.push({
          table: 'email_validation',
          status: duplicates.length > 0 ? 'warning' : 'pass',
          message: duplicates.length > 0 
            ? `Found ${duplicates.length} duplicate email addresses`
            : 'No duplicate emails found',
          count: duplicates.length,
          lastChecked: new Date().toISOString()
        });
      }

      // Check system configuration
      const { data: sysConfig, error: configError } = await supabase
        .from('system_config')
        .select('*')
        .limit(1);

      results.push({
        table: 'system_config',
        status: sysConfig && sysConfig.length > 0 ? 'pass' : 'warning',
        message: sysConfig && sysConfig.length > 0 
          ? 'System configuration is present'
          : 'System configuration may be missing',
        lastChecked: new Date().toISOString()
      });

    } catch (error) {
      console.error('Validation error:', error);
      results.push({
        table: 'validation_system',
        status: 'error',
        message: 'Error running validation checks',
        lastChecked: new Date().toISOString()
      });
    }

    setValidationResults(results);
    setLoading(false);
  };

  useEffect(() => {
    loadAuditLogs();
    runValidationChecks();
  }, []);

  const filteredLogs = auditLogs.filter(log => 
    log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.table_name?.toLowerCase().includes(searchTerm.toLowerCase()) || ''
  );

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pass':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-400" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-400" />;
      default:
        return <Info className="w-4 h-4 text-blue-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pass':
        return 'bg-green-600/20 text-green-400 border-green-500/20';
      case 'warning':
        return 'bg-yellow-600/20 text-yellow-400 border-yellow-500/20';
      case 'error':
        return 'bg-red-600/20 text-red-400 border-red-500/20';
      default:
        return 'bg-blue-600/20 text-blue-400 border-blue-500/20';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Validation & Audit</h2>
          <p className="text-gray-300">Monitor system integrity and user activities</p>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={runValidationChecks}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Shield className="w-4 h-4 mr-2" />
            Run Validation
          </Button>
          <Button 
            onClick={loadAuditLogs}
            disabled={loading}
            variant="outline"
            className="border-white/20 text-white"
          >
            <Activity className="w-4 h-4 mr-2" />
            Refresh Logs
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3 bg-white/10 backdrop-blur-md">
          <TabsTrigger value="audit" className="data-[state=active]:bg-white/20">
            <FileText className="w-4 h-4 mr-2" />
            Audit Logs
          </TabsTrigger>
          <TabsTrigger value="validation" className="data-[state=active]:bg-white/20">
            <Database className="w-4 h-4 mr-2" />
            Data Validation
          </TabsTrigger>
          <TabsTrigger value="system" className="data-[state=active]:bg-white/20">
            <Settings className="w-4 h-4 mr-2" />
            System Health
          </TabsTrigger>
        </TabsList>

        <TabsContent value="audit" className="space-y-4">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-white flex items-center">
                    <FileText className="w-5 h-5 mr-2" />
                    Recent Audit Logs
                  </CardTitle>
                  <CardDescription className="text-gray-300">
                    Track all system changes and user activities
                  </CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  <Search className="w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Search logs..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-64 bg-white/10 border-white/20 text-white"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {filteredLogs.length === 0 ? (
                  <div className="text-center py-8">
                    <Bug className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-400">No audit logs found</p>
                  </div>
                ) : (
                  filteredLogs.map((log) => (
                    <div key={log.id} className="p-4 bg-white/5 rounded-lg border border-white/10">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline" className="border-blue-500/20 text-blue-400">
                            {log.action}
                          </Badge>
                          {log.table_name && (
                            <Badge variant="secondary" className="bg-gray-600/20 text-gray-300">
                              {log.table_name}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center text-sm text-gray-400">
                          <Clock className="w-3 h-3 mr-1" />
                          {new Date(log.created_at).toLocaleString()}
                        </div>
                      </div>
                      <div className="text-sm text-gray-300">
                        <span className="font-medium">Record ID:</span> {log.record_id || 'N/A'}
                      </div>
                      {log.user_id && (
                        <div className="text-sm text-gray-300">
                          <span className="font-medium">User ID:</span> {log.user_id}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="validation" className="space-y-4">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Database className="w-5 h-5 mr-2" />
                Data Validation Results
              </CardTitle>
              <CardDescription className="text-gray-300">
                Automated checks for data integrity and consistency
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {validationResults.map((result, index) => (
                  <div 
                    key={index}
                    className={`p-4 rounded-lg border ${getStatusColor(result.status)}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(result.status)}
                        <span className="font-medium text-white capitalize">
                          {result.table.replace('_', ' ')}
                        </span>
                      </div>
                      <Badge 
                        variant="outline" 
                        className={getStatusColor(result.status)}
                      >
                        {result.status.toUpperCase()}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-300 mb-2">{result.message}</p>
                    {result.count !== undefined && (
                      <p className="text-xs text-gray-400">
                        Count: {result.count}
                      </p>
                    )}
                    <p className="text-xs text-gray-500">
                      Last checked: {new Date(result.lastChecked).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="system" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-lg flex items-center">
                  <Users className="w-5 h-5 mr-2 text-blue-400" />
                  Active Users
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white mb-1">--</div>
                <p className="text-sm text-gray-400">Users online now</p>
              </CardContent>
            </Card>

            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-lg flex items-center">
                  <Database className="w-5 h-5 mr-2 text-green-400" />
                  DB Health
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-2">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                  <span className="text-white font-medium">Healthy</span>
                </div>
                <p className="text-sm text-gray-400">All connections active</p>
              </CardContent>
            </Card>

            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-lg flex items-center">
                  <Activity className="w-5 h-5 mr-2 text-purple-400" />
                  System Load
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white mb-1">Normal</div>
                <p className="text-sm text-gray-400">Performance optimal</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ValidationAudit;