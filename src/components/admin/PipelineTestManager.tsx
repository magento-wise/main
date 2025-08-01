import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Play,
  Clock,
  CheckCircle,
  AlertTriangle,
  XCircle,
  RefreshCw,
  BarChart3,
  Settings,
  Zap
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface TestResult {
  id: string;
  overall_status: 'healthy' | 'degraded' | 'failed';
  successful_count: number;
  failed_count: number;
  total_time_ms: number;
  created_at: string;
  test_result: any;
}

interface TestStats {
  total_tests: number;
  healthy_tests: number;
  degraded_tests: number;
  failed_tests: number;
  avg_response_time_ms: number;
  success_rate: number;
}

const PipelineTestManager = () => {
  const [isRunningTest, setIsRunningTest] = useState(false);
  const [testType, setTestType] = useState<'quick' | 'full'>('quick');
  const queryClient = useQueryClient();

  // Get recent test results
  const { data: testResults, refetch: refetchResults } = useQuery({
    queryKey: ['pipeline-test-results'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pipeline_test_results')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      return data as TestResult[];
    },
    retry: false
  });

  // Get test statistics
  const { data: testStats, refetch: refetchStats } = useQuery({
    queryKey: ['pipeline-test-stats'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_pipeline_test_stats', {
        hours_back: 24
      });

      if (error) throw error;
      return data[0] as TestStats;
    },
    retry: false
  });

  // Run pipeline test mutation
  const runTestMutation = useMutation({
    mutationFn: async (type: 'quick' | 'full') => {
      const { data, error } = await supabase.functions.invoke('test-pipeline-functions', {
        body: {
          testSpecificFunction: type === 'quick' ? null : undefined,
          includeSlowTests: type === 'full'
        }
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast({
        title: "Test Completed",
        description: "Pipeline function test completed successfully",
      });
      refetchResults();
      refetchStats();
    },
    onError: (error: any) => {
      toast({
        title: "Test Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Schedule test mutation
  const scheduleTestMutation = useMutation({
    mutationFn: async (type: 'quick' | 'full') => {
      const { data, error } = await supabase.functions.invoke('schedule-pipeline-tests', {
        body: {
          testType: type,
          alertOnFailure: true
        }
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast({
        title: "Test Scheduled",
        description: "Pipeline test has been scheduled successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Scheduling Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const runTest = async () => {
    setIsRunningTest(true);
    try {
      await runTestMutation.mutateAsync(testType);
    } finally {
      setIsRunningTest(false);
    }
  };

  const scheduleTest = async () => {
    await scheduleTestMutation.mutateAsync(testType);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'degraded':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'failed':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'degraded':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Test Controls */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="flex items-center text-white">
            <Zap className="w-5 h-5 mr-2" />
            Pipeline Test Controls
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <input
                type="radio"
                id="quick-test"
                name="testType"
                value="quick"
                checked={testType === 'quick'}
                onChange={(e) => setTestType(e.target.value as 'quick' | 'full')}
                className="text-blue-600"
              />
              <label htmlFor="quick-test" className="text-white text-sm">Quick Test</label>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="radio"
                id="full-test"
                name="testType"
                value="full"
                checked={testType === 'full'}
                onChange={(e) => setTestType(e.target.value as 'quick' | 'full')}
                className="text-blue-600"
              />
              <label htmlFor="full-test" className="text-white text-sm">Full Test</label>
            </div>
          </div>

          <div className="flex space-x-2">
            <Button
              onClick={runTest}
              disabled={isRunningTest}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isRunningTest ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Running Test...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Run Test Now
                </>
              )}
            </Button>

            <Button
              onClick={scheduleTest}
              disabled={scheduleTestMutation.isPending}
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10"
            >
              <Clock className="w-4 h-4 mr-2" />
              Schedule Test
            </Button>
          </div>

          <div className="text-xs text-gray-400">
            <p><strong>Quick Test:</strong> Tests core functions only (faster)</p>
            <p><strong>Full Test:</strong> Tests all functions including slow ones</p>
          </div>
        </CardContent>
      </Card>

      {/* Test Statistics */}
      {testStats && (
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center text-white">
              <BarChart3 className="w-5 h-5 mr-2" />
              Test Statistics (Last 24 Hours)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-3 bg-white/5 rounded-lg">
                <div className="text-2xl font-bold text-blue-400">{testStats.total_tests}</div>
                <div className="text-sm text-gray-400">Total Tests</div>
              </div>
              <div className="text-center p-3 bg-white/5 rounded-lg">
                <div className="text-2xl font-bold text-green-400">{testStats.healthy_tests}</div>
                <div className="text-sm text-gray-400">Healthy</div>
              </div>
              <div className="text-center p-3 bg-white/5 rounded-lg">
                <div className="text-2xl font-bold text-yellow-400">{testStats.degraded_tests}</div>
                <div className="text-sm text-gray-400">Degraded</div>
              </div>
              <div className="text-center p-3 bg-white/5 rounded-lg">
                <div className="text-2xl font-bold text-red-400">{testStats.failed_tests}</div>
                <div className="text-sm text-gray-400">Failed</div>
              </div>
            </div>
            
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div className="text-center p-3 bg-white/5 rounded-lg">
                <div className="text-lg font-bold text-purple-400">
                  {testStats.success_rate?.toFixed(1) || 0}%
                </div>
                <div className="text-sm text-gray-400">Success Rate</div>
              </div>
              <div className="text-center p-3 bg-white/5 rounded-lg">
                <div className="text-lg font-bold text-orange-400">
                  {testStats.avg_response_time_ms?.toFixed(0) || 0}ms
                </div>
                <div className="text-sm text-gray-400">Avg Response</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Test Results */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="flex items-center text-white">
            <Settings className="w-5 h-5 mr-2" />
            Recent Test Results
          </CardTitle>
        </CardHeader>
        <CardContent>
          {testResults && testResults.length > 0 ? (
            <div className="space-y-3">
              {testResults.map((result) => (
                <div key={result.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                  <div className="flex items-center space-x-3">
                    {getStatusIcon(result.overall_status)}
                    <div>
                      <p className="text-white font-medium">
                        {new Date(result.created_at).toLocaleString()}
                      </p>
                      <p className="text-gray-400 text-sm">
                        {result.successful_count} succeeded, {result.failed_count} failed
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge 
                      variant="outline" 
                      className={getStatusColor(result.overall_status)}
                    >
                      {result.overall_status}
                    </Badge>
                    <span className="text-gray-400 text-sm">
                      {result.total_time_ms}ms
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400 text-center py-4">No test results found</p>
          )}
        </CardContent>
      </Card>

      {/* Information Alert */}
      <Alert className="border-blue-500 bg-blue-500/10">
        <Settings className="h-4 w-4 text-blue-400" />
        <AlertDescription className="text-blue-300">
          <strong>Cron Job Setup:</strong><br/>
          • Quick tests run every 15 minutes<br/>
          • Full tests run every 2 hours<br/>
          • Alerts are sent when functions fail<br/>
          • Results are stored for 30 days
        </AlertDescription>
      </Alert>
    </div>
  );
};

export default PipelineTestManager; 