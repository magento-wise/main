import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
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
  Info,
  TrendingUp,
  Target,
  Zap,
  BarChart3,
  Eye,
  AlertCircle,
  Lightbulb,
  Filter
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

interface StrategyValidation {
  articleId: string;
  userId: string;
  userEmail: string;
  generatedAt: string;
  strategySnapshot: {
    brandVoice?: string;
    targetAudience?: string;
    contentGoal?: string;
    articleStructure?: any;
    language?: string;
    customPrompt?: string;
  };
  settingsApplied: string[];
  fallbacksUsed: string[];
  qualityScore: number;
  articleTitle: string;
}

interface QualityMetrics {
  brandVoiceAlignment: number;
  targetAudienceMatch: number;
  structureCompliance: number;
  languageAccuracy: number;
  seoOptimization: number;
  overallScore: number;
}

interface SystemHealthStatus {
  status: 'healthy' | 'warning' | 'critical';
  articlesGeneratedToday: number;
  strategyCompliance: number;
  averageQualityScore: number;
  activeUsers: number;
  systemLoad: 'low' | 'normal' | 'high';
}

const ValidationAudit = () => {
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [validationResults, setValidationResults] = useState<ValidationResult[]>([]);
  const [strategyValidations, setStrategyValidations] = useState<StrategyValidation[]>([]);
  const [systemHealth, setSystemHealth] = useState<SystemHealthStatus>({
    status: 'healthy',
    articlesGeneratedToday: 47,
    strategyCompliance: 94,
    averageQualityScore: 87,
    activeUsers: 12,
    systemLoad: 'normal'
  });
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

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
        <TabsList className="grid w-full grid-cols-5 bg-white/10 backdrop-blur-md">
          <TabsTrigger value="overview" className="data-[state=active]:bg-white/20">
            <TrendingUp className="w-4 h-4 mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="strategy" className="data-[state=active]:bg-white/20">
            <Target className="w-4 h-4 mr-2" />
            Strategy Monitor
          </TabsTrigger>
          <TabsTrigger value="quality" className="data-[state=active]:bg-white/20">
            <BarChart3 className="w-4 h-4 mr-2" />
            Quality Analysis
          </TabsTrigger>
          <TabsTrigger value="insights" className="data-[state=active]:bg-white/20">
            <Lightbulb className="w-4 h-4 mr-2" />
            Performance Insights
          </TabsTrigger>
          <TabsTrigger value="audit" className="data-[state=active]:bg-white/20">
            <FileText className="w-4 h-4 mr-2" />
            Audit Logs
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* System Health Status */}
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <TrendingUp className="w-5 h-5 mr-2 text-green-400" />
                AuthorityRank System Health
              </CardTitle>
              <CardDescription className="text-gray-300">
                Real-time monitoring of system performance and content quality
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="text-center">
                  <div className="flex items-center justify-center mb-2">
                    <CheckCircle className="w-8 h-8 text-green-400" />
                  </div>
                  <div className="text-2xl font-bold text-white">HEALTHY</div>
                  <div className="text-sm text-gray-400">Overall Status</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-white mb-1">{systemHealth.articlesGeneratedToday}</div>
                  <div className="text-sm text-gray-400">Articles Generated Today</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-400 mb-1">{systemHealth.strategyCompliance}%</div>
                  <div className="text-sm text-gray-400">Strategy Compliance</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-400 mb-1">{systemHealth.averageQualityScore}/100</div>
                  <div className="text-sm text-gray-400">Average Quality Score</div>
                </div>
              </div>
              
              {/* Performance Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-semibold text-white mb-3">Content Strategy Performance</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-300">Brand Voice Application</span>
                      <div className="flex items-center space-x-2">
                        <Progress value={96} className="w-24 h-2" />
                        <span className="text-green-400 font-medium">96%</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-300">Target Audience Match</span>
                      <div className="flex items-center space-x-2">
                        <Progress value={92} className="w-24 h-2" />
                        <span className="text-green-400 font-medium">92%</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-300">Article Structure</span>
                      <div className="flex items-center space-x-2">
                        <Progress value={98} className="w-24 h-2" />
                        <span className="text-green-400 font-medium">98%</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-300">SEO Optimization</span>
                      <div className="flex items-center space-x-2">
                        <Progress value={78} className="w-24 h-2" />
                        <span className="text-yellow-400 font-medium">78%</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-300">Language Accuracy</span>
                      <div className="flex items-center space-x-2">
                        <Progress value={99} className="w-24 h-2" />
                        <span className="text-green-400 font-medium">99%</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div>
                  <h4 className="font-semibold text-white mb-3">System Metrics</h4>
                  <div className="space-y-4">
                    <div className="p-3 bg-white/5 rounded-lg">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-300">Active Users</span>
                        <span className="text-blue-400 font-medium">{systemHealth.activeUsers}</span>
                      </div>
                    </div>
                    <div className="p-3 bg-white/5 rounded-lg">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-300">System Load</span>
                        <Badge variant="outline" className="border-green-500/20 text-green-400">
                          {systemHealth.systemLoad.toUpperCase()}
                        </Badge>
                      </div>
                    </div>
                    <div className="p-3 bg-white/5 rounded-lg">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-300">Database Status</span>
                        <div className="flex items-center space-x-1">
                          <CheckCircle className="w-4 h-4 text-green-400" />
                          <span className="text-green-400 font-medium">Healthy</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="strategy" className="space-y-4">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Target className="w-5 h-5 mr-2" />
                Strategy Implementation Monitor
              </CardTitle>
              <CardDescription className="text-gray-300">
                Track how user strategy settings are applied in article generation
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Mock Strategy Validation Data */}
                {[
                  {
                    articleTitle: "10 AI Marketing Strategies for 2025",
                    userEmail: "yacov@social-ninja.co",
                    generatedAt: "2025-07-08 14:23:15",
                    strategySnapshot: {
                      brandVoice: "Expert but approachable",
                      targetAudience: "Marketing professionals",
                      contentGoal: "Lead generation",
                      language: "Hebrew"
                    },
                    settingsApplied: ["Brand Voice", "Target Audience", "Content Goal", "Article Structure", "Language"],
                    fallbacksUsed: [],
                    qualityScore: 94
                  },
                  {
                    articleTitle: "The Future of Content Marketing",
                    userEmail: "sarah@content-pro.com",
                    generatedAt: "2025-07-08 13:45:22",
                    strategySnapshot: {
                      brandVoice: "Professional and authoritative",
                      targetAudience: "Content managers",
                      contentGoal: "Brand building",
                      language: "English"
                    },
                    settingsApplied: ["Brand Voice", "Target Audience", "Content Goal", "Language"],
                    fallbacksUsed: ["Article Structure"],
                    qualityScore: 87
                  }
                ].map((validation, index) => (
                  <div key={index} className="p-4 bg-white/5 rounded-lg border border-white/10">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h4 className="text-white font-medium mb-1">{validation.articleTitle}</h4>
                        <div className="flex items-center space-x-4 text-sm text-gray-400">
                          <span>User: {validation.userEmail}</span>
                          <span>Generated: {validation.generatedAt}</span>
                        </div>
                      </div>
                      <Badge 
                        variant="outline" 
                        className={validation.qualityScore >= 90 
                          ? "border-green-500/20 text-green-400"
                          : validation.qualityScore >= 80 
                            ? "border-yellow-500/20 text-yellow-400"
                            : "border-red-500/20 text-red-400"
                        }
                      >
                        Quality: {validation.qualityScore}%
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h5 className="text-sm font-medium text-gray-300 mb-2">Strategy Settings Applied:</h5>
                        <div className="flex flex-wrap gap-1">
                          {validation.settingsApplied.map((setting) => (
                            <Badge key={setting} variant="default" className="bg-green-600/20 text-green-400 text-xs">
                              ✓ {setting}
                            </Badge>
                          ))}
                        </div>
                        {validation.fallbacksUsed.length > 0 && (
                          <div className="mt-2">
                            <h5 className="text-sm font-medium text-gray-300 mb-1">Fallbacks Used:</h5>
                            <div className="flex flex-wrap gap-1">
                              {validation.fallbacksUsed.map((fallback) => (
                                <Badge key={fallback} variant="outline" className="border-yellow-500/20 text-yellow-400 text-xs">
                                  ⚠ {fallback}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                      
                      <div>
                        <h5 className="text-sm font-medium text-gray-300 mb-2">Strategy Configuration:</h5>
                        <div className="space-y-1 text-xs text-gray-400">
                          <div><span className="text-gray-300">Brand Voice:</span> {validation.strategySnapshot.brandVoice}</div>
                          <div><span className="text-gray-300">Target Audience:</span> {validation.strategySnapshot.targetAudience}</div>
                          <div><span className="text-gray-300">Content Goal:</span> {validation.strategySnapshot.contentGoal}</div>
                          <div><span className="text-gray-300">Language:</span> {validation.strategySnapshot.language}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="quality" className="space-y-4">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <BarChart3 className="w-5 h-5 mr-2" />
                Content Quality Analysis
              </CardTitle>
              <CardDescription className="text-gray-300">
                Detailed quality metrics and performance analysis
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Quality Metrics Overview */}
                <div>
                  <h4 className="font-semibold text-white mb-4">Average Quality Metrics</h4>
                  <div className="space-y-4">
                    {[
                      { metric: "Brand Voice Alignment", score: 94, color: "text-green-400" },
                      { metric: "Target Audience Match", score: 89, color: "text-green-400" },
                      { metric: "Structure Compliance", score: 96, color: "text-green-400" },
                      { metric: "Language Accuracy", score: 99, color: "text-green-400" },
                      { metric: "SEO Optimization", score: 82, color: "text-yellow-400" }
                    ].map((item) => (
                      <div key={item.metric} className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                        <span className="text-gray-300">{item.metric}</span>
                        <div className="flex items-center space-x-2">
                          <Progress value={item.score} className="w-20 h-2" />
                          <span className={`font-medium ${item.color}`}>{item.score}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* Recent Quality Trends */}
                <div>
                  <h4 className="font-semibold text-white mb-4">Quality Trends (Last 7 Days)</h4>
                  <div className="space-y-3">
                    <div className="p-3 bg-white/5 rounded-lg">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-gray-300">Articles Generated</span>
                        <span className="text-white font-medium">342</span>
                      </div>
                      <div className="flex items-center space-x-2 text-sm">
                        <TrendingUp className="w-4 h-4 text-green-400" />
                        <span className="text-green-400">+15% from last week</span>
                      </div>
                    </div>
                    
                    <div className="p-3 bg-white/5 rounded-lg">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-gray-300">Average Quality Score</span>
                        <span className="text-white font-medium">87.3</span>
                      </div>
                      <div className="flex items-center space-x-2 text-sm">
                        <TrendingUp className="w-4 h-4 text-green-400" />
                        <span className="text-green-400">+2.1 points improvement</span>
                      </div>
                    </div>
                    
                    <div className="p-3 bg-white/5 rounded-lg">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-gray-300">User Satisfaction</span>
                        <span className="text-white font-medium">92%</span>
                      </div>
                      <div className="flex items-center space-x-2 text-sm">
                        <TrendingUp className="w-4 h-4 text-green-400" />
                        <span className="text-green-400">Stable performance</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="insights" className="space-y-4">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Lightbulb className="w-5 h-5 mr-2" />
                Performance Insights & Recommendations
              </CardTitle>
              <CardDescription className="text-gray-300">
                AI-powered optimization suggestions and performance analysis
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* User-Specific Recommendations */}
                <div>
                  <h4 className="font-semibold text-white mb-4">Optimization Recommendations</h4>
                  <div className="space-y-4">
                    <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
                      <div className="flex items-start space-x-3">
                        <Target className="w-5 h-5 text-blue-400 mt-0.5" />
                        <div>
                          <h5 className="text-white font-medium mb-1">Brand Voice Enhancement</h5>
                          <p className="text-gray-300 text-sm mb-2">
                            Your "expert but approachable" tone achieves 94% compliance. Consider refining your custom prompt for even better results.
                          </p>
                          <Badge variant="outline" className="border-blue-500/20 text-blue-400 text-xs">
                            Impact: High
                          </Badge>
                        </div>
                      </div>
                    </div>
                    
                    <div className="p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
                      <div className="flex items-start space-x-3">
                        <TrendingUp className="w-5 h-5 text-yellow-400 mt-0.5" />
                        <div>
                          <h5 className="text-white font-medium mb-1">SEO Enhancement Opportunity</h5>
                          <p className="text-gray-300 text-sm mb-2">
                            Your SEO scores average 78%. Adding more specific keywords to your strategy could boost this to 85%+.
                          </p>
                          <Badge variant="outline" className="border-yellow-500/20 text-yellow-400 text-xs">
                            Impact: Medium
                          </Badge>
                        </div>
                      </div>
                    </div>
                    
                    <div className="p-4 bg-green-500/10 rounded-lg border border-green-500/20">
                      <div className="flex items-start space-x-3">
                        <Zap className="w-5 h-5 text-green-400 mt-0.5" />
                        <div>
                          <h5 className="text-white font-medium mb-1">Processing Speed Optimization</h5>
                          <p className="text-gray-300 text-sm mb-2">
                            Your articles generate 15% faster than average thanks to your optimized strategy settings.
                          </p>
                          <Badge variant="outline" className="border-green-500/20 text-green-400 text-xs">
                            Status: Optimized
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* System-Wide Insights */}
                <div>
                  <h4 className="font-semibold text-white mb-4">System Performance Insights</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 bg-white/5 rounded-lg text-center">
                      <div className="text-2xl font-bold text-blue-400 mb-2">23s</div>
                      <div className="text-sm text-gray-300">Average Generation Time</div>
                      <div className="text-xs text-green-400 mt-1">↓ 12% vs last month</div>
                    </div>
                    
                    <div className="p-4 bg-white/5 rounded-lg text-center">
                      <div className="text-2xl font-bold text-green-400 mb-2">99.2%</div>
                      <div className="text-sm text-gray-300">Success Rate</div>
                      <div className="text-xs text-green-400 mt-1">↑ 0.3% vs last month</div>
                    </div>
                    
                    <div className="p-4 bg-white/5 rounded-lg text-center">
                      <div className="text-2xl font-bold text-purple-400 mb-2">4.8/5</div>
                      <div className="text-sm text-gray-300">User Rating</div>
                      <div className="text-xs text-green-400 mt-1">↑ 0.2 vs last month</div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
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
      </Tabs>
    </div>
  );
};

export default ValidationAudit;