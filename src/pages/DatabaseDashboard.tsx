import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Database, 
  Table, 
  Workflow, 
  Settings, 
  Bot, 
  Mail, 
  Shield, 
  CreditCard, 
  BarChart3,
  FileText,
  Clock,
  Zap,
  Activity,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  Eye,
  MoreHorizontal,
  Play,
  Pause,
  Trash2,
  Edit,
  Copy,
  Download,
  Upload,
  Search,
  Filter,
  Plus,
  Users,
  Video,
  FileVideo,
  Article,
  Globe,
  Server,
  Cpu,
  HardDrive,
  Network,
  Database as DatabaseIcon,
  Layers,
  GitBranch,
  Code,
  Terminal,
  Monitor,
  Gauge,
  TrendingUp,
  TrendingDown,
  Circle,
  Square,
  Triangle
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface DatabaseMetrics {
  totalTables: number;
  totalFunctions: number;
  totalEdgeFunctions: number;
  totalCronJobs: number;
  activeConnections: number;
  databaseSize: string;
  queryPerformance: number;
  errorRate: number;
}

interface PipelineStage {
  name: string;
  count: number;
  description: string;
  color: string;
  icon: React.ReactNode;
}

interface DatabaseCard {
  id: string;
  title: string;
  description: string;
  status: 'active' | 'inactive' | 'error' | 'processing';
  source: string;
  timestamp: string;
  author: string;
  strategicValue: string;
  thumbnail?: string;
}

const DatabaseDashboard = () => {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<DatabaseMetrics>({
    totalTables: 0,
    totalFunctions: 0,
    totalEdgeFunctions: 0,
    totalCronJobs: 0,
    activeConnections: 0,
    databaseSize: '0 MB',
    queryPerformance: 0,
    errorRate: 0
  });
  const [pipelineStages, setPipelineStages] = useState<PipelineStage[]>([]);
  const [databaseCards, setDatabaseCards] = useState<DatabaseCard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDatabaseData();
  }, []);

  const fetchDatabaseData = async () => {
    try {
      setLoading(true);
      
      // Fetch database metrics
      const { data: tables } = await supabase
        .from('information_schema.tables')
        .select('table_name')
        .eq('table_schema', 'public');

      const { data: functions } = await supabase
        .rpc('get_all_cron_jobs_with_last_run');

      // Mock data for demonstration
      setMetrics({
        totalTables: tables?.length || 45,
        totalFunctions: 40,
        totalEdgeFunctions: 25,
        totalCronJobs: 3,
        activeConnections: 12,
        databaseSize: '2.4 GB',
        queryPerformance: 98.5,
        errorRate: 0.2
      });

      // Set pipeline stages
      setPipelineStages([
        {
          name: 'Raw Data',
          count: 1250,
          description: 'Unprocessed records',
          color: 'bg-gray-50 border-gray-200 text-gray-700',
          icon: <Database className="w-4 h-4" />
        },
        {
          name: 'Processing',
          count: 89,
          description: 'Being analyzed',
          color: 'bg-yellow-50 border-yellow-200 text-yellow-700',
          icon: <RefreshCw className="w-4 h-4" />
        },
        {
          name: 'Validation',
          count: 156,
          description: 'Quality checks',
          color: 'bg-orange-50 border-orange-200 text-orange-700',
          icon: <CheckCircle className="w-4 h-4" />
        },
        {
          name: 'Transformation',
          count: 234,
          description: 'Data conversion',
          color: 'bg-purple-50 border-purple-200 text-purple-700',
          icon: <Zap className="w-4 h-4" />
        },
        {
          name: 'Enrichment',
          count: 67,
          description: 'Adding metadata',
          color: 'bg-green-50 border-green-200 text-green-700',
          icon: <Plus className="w-4 h-4" />
        },
        {
          name: 'Ready',
          count: 445,
          description: 'Available for use',
          color: 'bg-blue-50 border-blue-200 text-blue-700',
          icon: <Eye className="w-4 h-4" />
        },
        {
          name: 'Complete',
          count: 1234,
          description: 'Fully processed',
          color: 'bg-teal-50 border-teal-200 text-teal-700',
          icon: <CheckCircle className="w-4 h-4" />
        }
      ]);

      // Set database cards
      setDatabaseCards([
        {
          id: '1',
          title: 'YouTube Video Processing Pipeline',
          description: 'Automated video analysis and transcript generation for content optimization',
          status: 'active',
          source: 'YouTube API',
          timestamp: '2 hours ago',
          author: 'System Process',
          strategicValue: 'High SEO impact, content discovery optimization'
        },
        {
          id: '2',
          title: 'Article Generation Workflow',
          description: 'AI-powered article creation from video transcripts with strategic optimization',
          status: 'processing',
          source: 'OpenAI GPT-4',
          timestamp: '15 minutes ago',
          author: 'AI Assistant',
          strategicValue: 'Content automation, SEO enhancement'
        },
        {
          id: '3',
          title: 'User Analytics Dashboard',
          description: 'Real-time user behavior tracking and performance metrics visualization',
          status: 'active',
          source: 'Analytics Engine',
          timestamp: '1 hour ago',
          author: 'Analytics System',
          strategicValue: 'User insights, performance optimization'
        },
        {
          id: '4',
          title: 'Cron Job Execution Log',
          description: 'Scheduled task monitoring and execution history for system maintenance',
          status: 'active',
          source: 'Cron System',
          timestamp: '30 minutes ago',
          author: 'System Scheduler',
          strategicValue: 'System reliability, automated maintenance'
        },
        {
          id: '5',
          title: 'Database Backup System',
          description: 'Automated database backups and recovery procedures for data protection',
          status: 'active',
          source: 'Backup Service',
          timestamp: '6 hours ago',
          author: 'Backup Manager',
          strategicValue: 'Data security, disaster recovery'
        },
        {
          id: '6',
          title: 'API Rate Limiting Monitor',
          description: 'Real-time API usage tracking and rate limit management for external services',
          status: 'error',
          source: 'API Gateway',
          timestamp: '5 minutes ago',
          author: 'API Monitor',
          strategicValue: 'Service reliability, cost optimization'
        }
      ]);

    } catch (error) {
      console.error('Error fetching database data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-600';
      case 'processing': return 'bg-blue-600';
      case 'error': return 'bg-red-600';
      case 'inactive': return 'bg-gray-600';
      default: return 'bg-gray-600';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return '● Active';
      case 'processing': return '● Processing';
      case 'error': return '● Error';
      case 'inactive': return '● Inactive';
      default: return '● Unknown';
    }
  };

  if (loading) {
    return (
      <div className="bg-gradient-to-br from-blue-600 to-blue-800 min-h-screen flex items-center justify-center">
        <div className="text-white text-center">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4" />
          <p>Loading Database Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-blue-600 to-blue-800 min-h-screen">
      {/* Header Navigation */}
      <header className="flex justify-between items-center p-6 text-white">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Database className="w-8 h-8" />
            Database Dashboard
          </h1>
          <p className="text-blue-100 mt-1">Welcome back, {user?.email || 'Developer'}</p>
        </div>
        <div className="flex gap-3">
          <Button 
            onClick={fetchDatabaseData}
            className="bg-blue-500 hover:bg-blue-600 px-4 py-2 rounded-lg font-semibold flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh Data
          </Button>
          <Button className="bg-white text-blue-800 hover:bg-gray-50 px-4 py-2 rounded-lg font-semibold flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Settings
          </Button>
        </div>
      </header>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 px-6 mb-8">
        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 text-white border border-white/20">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-blue-100 text-sm font-medium">Total Tables</p>
              <p className="text-4xl font-bold mt-2">{metrics.totalTables}</p>
              <p className="text-green-300 text-sm mt-2">+2 this week</p>
            </div>
            <div className="text-blue-200 text-2xl">
              <Table className="w-8 h-8" />
            </div>
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 text-white border border-white/20">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-blue-100 text-sm font-medium">Database Functions</p>
              <p className="text-4xl font-bold mt-2">{metrics.totalFunctions}</p>
              <p className="text-green-300 text-sm mt-2">98.5% success rate</p>
            </div>
            <div className="text-green-400 text-2xl">
              <Zap className="w-8 h-8" />
            </div>
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 text-white border border-white/20">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-blue-100 text-sm font-medium">Active Connections</p>
              <p className="text-4xl font-bold mt-2">{metrics.activeConnections}</p>
              <p className="text-green-300 text-sm mt-2">Optimal performance</p>
            </div>
            <div className="text-blue-200 text-2xl">
              <Network className="w-8 h-8" />
            </div>
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 text-white border border-white/20">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-blue-100 text-sm font-medium">Database Size</p>
              <p className="text-4xl font-bold mt-2">{metrics.databaseSize}</p>
              <p className="text-green-300 text-sm mt-2">+0.2 GB today</p>
            </div>
            <div className="text-blue-200 text-2xl">
              <HardDrive className="w-8 h-8" />
            </div>
          </div>
        </div>
      </div>

      {/* Workflow Status Pipeline */}
      <div className="px-6 mb-8">
        <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
          <Workflow className="w-6 h-6" />
          Data Processing Pipeline
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-4">
          {pipelineStages.map((stage, index) => (
            <div key={index} className={`${stage.color} rounded-xl p-4 text-center border`}>
              <div className="flex items-center justify-center gap-2 mb-2">
                {stage.icon}
                <div className="text-sm font-medium">{stage.name}</div>
              </div>
              <div className="text-3xl font-bold mb-2">{stage.count}</div>
              <div className="text-xs italic">{stage.description}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Database Cards Section */}
      <div className="px-6 pb-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Database className="w-6 h-6" />
            Database Systems ({databaseCards.length})
          </h2>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" className="bg-white/10 p-2 rounded-lg text-white hover:bg-white/20">
              <Search className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" className="bg-white/10 p-2 rounded-lg text-white hover:bg-white/20">
              <Filter className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" className="bg-white/10 p-2 rounded-lg text-white hover:bg-white/20">
              <Download className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" className="bg-white/10 px-3 py-2 rounded-lg text-white hover:bg-white/20 text-sm">
              View All
            </Button>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {databaseCards.map((card) => (
            <div key={card.id} className="bg-gray-900 rounded-xl overflow-hidden border border-gray-700">
              {/* Card Header with Thumbnail */}
              <div className="relative h-48 bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
                <div className="text-center text-gray-400">
                  <Database className="w-16 h-16 mx-auto mb-2" />
                  <p className="text-sm">{card.source}</p>
                </div>
                
                {/* Top Status Badge */}
                <div className="absolute top-3 left-3 bg-blue-600 text-white px-2 py-1 rounded text-xs font-medium">
                  {card.source}
                </div>
                
                {/* Status Indicator */}
                <div className={`absolute bottom-3 left-3 ${getStatusColor(card.status)} text-white px-2 py-1 rounded text-xs font-medium`}>
                  {getStatusText(card.status)}
                </div>
                
                {/* Timestamp */}
                <div className="absolute bottom-3 right-3 text-white text-xs bg-black/50 px-2 py-1 rounded">
                  {card.timestamp}
                </div>
              </div>
              
              {/* Card Content */}
              <div className="p-4">
                <h3 className="font-bold text-white text-lg mb-2 line-clamp-2">
                  {card.title}
                </h3>
                <p className="text-gray-300 text-sm mb-3 line-clamp-3">
                  {card.description}
                </p>
                
                {/* Metadata */}
                <div className="flex items-center gap-2 text-gray-400 text-sm mb-4">
                  <span>{card.author}</span>
                </div>
                
                {/* Strategic Value */}
                <p className="text-gray-400 text-xs mb-4">
                  {card.strategicValue}
                </p>
                
                {/* Action Buttons */}
                <div className="flex gap-2">
                  <Button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-medium">
                    <Eye className="w-4 h-4 mr-2" />
                    View Details
                  </Button>
                  <Button variant="ghost" size="sm" className="bg-gray-700 hover:bg-gray-600 text-white p-2 rounded-lg">
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="sm" className="bg-gray-700 hover:bg-gray-600 text-white p-2 rounded-lg">
                    <MoreHorizontal className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DatabaseDashboard;
