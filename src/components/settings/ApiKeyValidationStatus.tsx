import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Shield, CheckCircle, XCircle, AlertTriangle, Clock, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

interface ValidationStatus {
  id: string;
  api_provider: string;
  validation_status: string;
  last_validated_at: string;
  failure_count: number;
  next_retry_at?: string;
  error_message?: string;
  response_time_ms?: number;
}

export const ApiKeyValidationStatus = () => {
  const { user } = useAuth();
  const [validations, setValidations] = useState<ValidationStatus[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastValidationRun, setLastValidationRun] = useState<string | null>(null);

  const fetchValidationStatus = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('api_key_validations')
        .select('*')
        .eq('user_id', user.id)
        .order('last_validated_at', { ascending: false });

      if (error) throw error;
      setValidations(data || []);
      
      // Get the most recent validation timestamp
      if (data && data.length > 0) {
        setLastValidationRun(data[0].last_validated_at);
      }
    } catch (error) {
      console.error('Error fetching validation status:', error);
    }
  };

  const runManualValidation = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('validate-api-keys', {
        body: { manual: true, userId: user?.id }
      });

      if (error) throw error;

      toast({
        title: "Validation Complete",
        description: `Checked ${data.summary?.totalKeys || 0} API keys`,
      });

      // Refresh the validation status
      await fetchValidationStatus();
    } catch (error) {
      console.error('Error running manual validation:', error);
      toast({
        title: "Validation Failed",
        description: "Could not run API key validation",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'valid':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'invalid':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'needs_attention':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      default:
        return <Clock className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'valid':
        return 'default';
      case 'invalid':
        return 'destructive';
      case 'needs_attention':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  const formatProvider = (provider: string) => {
    const providers: Record<string, string> = {
      openai: 'OpenAI',
      anthropic: 'Anthropic Claude',
      youtube: 'YouTube Data API',
      resend: 'Resend Email'
    };
    return providers[provider] || provider;
  };

  useEffect(() => {
    fetchValidationStatus();
  }, [user]);

  const validCount = validations.filter(v => v.validation_status === 'valid').length;
  const invalidCount = validations.filter(v => v.validation_status === 'invalid').length;
  const attentionCount = validations.filter(v => v.validation_status === 'needs_attention').length;

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Shield className="w-5 h-5 mr-2" />
          API Key Validation Status
        </CardTitle>
        <CardDescription className="text-gray-300">
          Automated daily validation of your API keys
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-green-400">{validCount}</div>
            <div className="text-sm text-gray-400">Valid</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-400">{invalidCount}</div>
            <div className="text-sm text-gray-400">Invalid</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-yellow-400">{attentionCount}</div>
            <div className="text-sm text-gray-400">Needs Attention</div>
          </div>
        </div>

        {/* Last Validation Run */}
        {lastValidationRun && (
          <div className="text-sm text-gray-400">
            Last validation: {new Date(lastValidationRun).toLocaleString()}
          </div>
        )}

        {/* Manual Validation Button */}
        <Button 
          onClick={runManualValidation} 
          disabled={loading}
          className="w-full"
          variant="outline"
        >
          {loading ? (
            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Shield className="w-4 h-4 mr-2" />
          )}
          Run Manual Validation
        </Button>

        {/* Validation Results */}
        <div className="space-y-2">
          {validations.length === 0 ? (
            <div className="text-center text-gray-400 py-4">
              No API keys to validate
            </div>
          ) : (
            validations.map((validation) => (
              <div key={validation.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                <div className="flex items-center space-x-3">
                  {getStatusIcon(validation.validation_status)}
                  <div>
                    <div className="text-white font-medium">
                      {formatProvider(validation.api_provider)}
                    </div>
                    {validation.error_message && (
                      <div className="text-xs text-red-400">
                        {validation.error_message}
                      </div>
                    )}
                    {validation.response_time_ms && (
                      <div className="text-xs text-gray-400">
                        Response time: {validation.response_time_ms}ms
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge variant={getStatusVariant(validation.validation_status)}>
                    {validation.validation_status}
                  </Badge>
                  {validation.failure_count > 0 && (
                    <Badge variant="destructive">
                      {validation.failure_count} failures
                    </Badge>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Next Validation Info */}
        <div className="text-xs text-gray-400 text-center">
          Automatic validation runs daily at 3:00 AM UTC
        </div>
      </CardContent>
    </Card>
  );
};