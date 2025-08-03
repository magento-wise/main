import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Database, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  RefreshCw,
  Eye,
  EyeOff,
  User,
  Key
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

interface DiagnosticResult {
  test: string;
  status: 'success' | 'error' | 'warning';
  message: string;
  data?: any;
}

const DiagnosticQueries = () => {
  const { user } = useAuth();
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState<DiagnosticResult[]>([]);
  const [showRawData, setShowRawData] = useState(false);

  const runDiagnostics = async () => {
    setTesting(true);
    setResults([]);

    const diagnosticResults: DiagnosticResult[] = [];

    try {
      // Test 1: Check user context
      diagnosticResults.push({
        test: 'User Authentication',
        status: user ? 'success' : 'error',
        message: user ? `Authenticated as: ${user.email}` : 'No user authenticated',
        data: { userId: user?.id, email: user?.email }
      });

      if (!user) {
        setResults(diagnosticResults);
        setTesting(false);
        return;
      }

      // Test 2: Query all API key tables
      const { data: youtubeKeys, error: youtubeError } = await supabase
        .from('youtube_api_keys')
        .select('*')
        .eq('status', 'active');

      const { data: openaiKeys, error: openaiError } = await supabase
        .from('openai_api_keys')
        .select('*')
        .eq('status', 'active');

      const totalKeys = (youtubeKeys?.length || 0) + (openaiKeys?.length || 0);
      const hasErrors = youtubeError || openaiError;

      diagnosticResults.push({
        test: 'API Keys Query',
        status: hasErrors ? 'error' : 'success',
        message: hasErrors 
          ? `Query failed: ${youtubeError?.message || openaiError?.message}` 
          : `Found ${totalKeys} API keys (YouTube: ${youtubeKeys?.length || 0}, OpenAI: ${openaiKeys?.length || 0})`,
        data: { youtubeKeys, openaiKeys, youtubeError, openaiError }
      });

      // Test 3: Check RLS policies
      const { data: rlsTest, error: rlsError } = await supabase
        .rpc('user_has_privilege', { 
          p_user_id: user.id, 
          p_privilege: 'admin_full_access' 
        });

      diagnosticResults.push({
        test: 'RLS Policies',
        status: rlsError ? 'warning' : 'success',
        message: rlsError 
          ? `RLS test failed: ${rlsError.message}` 
          : `User privilege check: ${rlsTest ? 'Admin' : 'Regular user'}`,
        data: { rlsTest, error: rlsError }
      });

      // Test 4: Customer relationship
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id, full_name, email, plan')
        .eq('user_id', user.id)
        .maybeSingle();

      diagnosticResults.push({
        test: 'Customer Relationship',
        status: customerError ? 'error' : customer ? 'success' : 'warning',
        message: customerError 
          ? `Customer query failed: ${customerError.message}` 
          : customer 
            ? `Customer found: ${customer.full_name} (${customer.plan})`
            : 'No customer record found',
        data: { customer, error: customerError }
      });

      // Test 5: Validation status
      const { data: validations, error: validationError } = await supabase
        .from('api_key_validations')
        .select('*')
        .eq('user_id', user.id)
        .order('last_validated_at', { ascending: false })
        .limit(5);

      diagnosticResults.push({
        test: 'API Key Validations',
        status: validationError ? 'error' : 'success',
        message: validationError 
          ? `Validation query failed: ${validationError.message}` 
          : `Found ${validations?.length || 0} validation records`,
        data: { validations, error: validationError }
      });

      // Test 6: Active keys breakdown - Use combined data from both API key tables
      const allApiKeys = [...(youtubeKeys || []), ...(openaiKeys || [])];
      if (allApiKeys.length > 0) {
        const activeKeys = allApiKeys.filter(key => key.status === 'active');
        const providers = ['youtube', 'openai'].filter(provider => {
          if (provider === 'youtube') return (youtubeKeys?.length || 0) > 0;
          if (provider === 'openai') return (openaiKeys?.length || 0) > 0;
          return false;
        });
        
        diagnosticResults.push({
          test: 'Active Keys Analysis',
          status: activeKeys.length > 0 ? 'success' : 'warning',
          message: `${activeKeys.length} active keys across ${providers.length} providers: ${providers.join(', ')}`,
          data: { 
            totalKeys: allApiKeys.length,
            activeKeys: activeKeys.length,
            providers,
            keysByProvider: providers.map(provider => ({
              provider,
              count: provider === 'youtube' ? (youtubeKeys?.length || 0) : (openaiKeys?.length || 0)
            }))
          }
        });
      }

      setResults(diagnosticResults);

      // Summary toast
      const errors = diagnosticResults.filter(r => r.status === 'error').length;
      const warnings = diagnosticResults.filter(r => r.status === 'warning').length;

      toast({
        title: "Diagnostic Complete",
        description: `${diagnosticResults.length - errors - warnings} passed, ${warnings} warnings, ${errors} errors`,
        variant: errors > 0 ? "destructive" : warnings > 0 ? "default" : "default"
      });

    } catch (error) {
      console.error('Diagnostic error:', error);
      diagnosticResults.push({
        test: 'Diagnostic Framework',
        status: 'error',
        message: `Diagnostic failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        data: error
      });
      setResults(diagnosticResults);
    } finally {
      setTesting(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      default:
        return <RefreshCw className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success': return 'border-green-500/30 bg-green-500/10';
      case 'error': return 'border-red-500/30 bg-red-500/10';
      case 'warning': return 'border-yellow-500/30 bg-yellow-500/10';
      default: return 'border-gray-500/30 bg-gray-500/10';
    }
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Database className="w-5 h-5" />
          Database Diagnostic Queries
        </CardTitle>
        <CardDescription className="text-gray-300">
          Run diagnostic queries to verify API key storage and database integration
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-3">
          <Button 
            onClick={runDiagnostics}
            disabled={testing}
            className="bg-purple-600 hover:bg-purple-700"
          >
            <Database className={`w-4 h-4 mr-2 ${testing ? 'animate-spin' : ''}`} />
            {testing ? 'Running Diagnostics...' : 'Run Database Diagnostics'}
          </Button>
          
          {results.length > 0 && (
            <Button 
              variant="outline"
              onClick={() => setShowRawData(!showRawData)}
              className="border-white/20 text-white"
            >
              {showRawData ? <EyeOff className="w-4 h-4 mr-2" /> : <Eye className="w-4 h-4 mr-2" />}
              {showRawData ? 'Hide Raw Data' : 'Show Raw Data'}
            </Button>
          )}
        </div>

        {results.length > 0 && (
          <div className="space-y-3">
            <div className="flex gap-4">
              <Badge className="bg-green-600">
                {results.filter(r => r.status === 'success').length} Passed
              </Badge>
              <Badge variant="destructive">
                {results.filter(r => r.status === 'error').length} Errors
              </Badge>
              <Badge variant="secondary">
                {results.filter(r => r.status === 'warning').length} Warnings
              </Badge>
            </div>

            <div className="space-y-2">
              {results.map((result, index) => (
                <div 
                  key={index}
                  className={`p-3 rounded-lg border ${getStatusColor(result.status)}`}
                >
                  <div className="flex items-center gap-3">
                    {getStatusIcon(result.status)}
                    <div className="flex-1">
                      <div className="font-medium text-white text-sm">
                        {result.test}
                      </div>
                      <div className="text-gray-300 text-sm">
                        {result.message}
                      </div>
                    </div>
                  </div>
                  
                  {showRawData && result.data && (
                    <div className="mt-3 p-2 bg-black/20 rounded text-xs text-gray-400 font-mono overflow-x-auto max-h-40 overflow-y-auto">
                      <pre>{JSON.stringify(result.data, null, 2)}</pre>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick User Info */}
        {user && (
          <div className="mt-6 p-4 bg-white/5 rounded-lg border border-white/10">
            <h4 className="text-white font-medium mb-3 flex items-center gap-2">
              <User className="w-4 h-4" />
              Current User Context
            </h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-400">User ID:</span>
                <span className="ml-2 text-white font-mono text-xs">
                  {user.id}
                </span>
              </div>
              <div>
                <span className="text-gray-400">Email:</span>
                <span className="ml-2 text-white">
                  {user.email}
                </span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default DiagnosticQueries;