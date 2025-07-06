import React, { useState, useEffect } from 'react';
import { 
  Play, 
  Pause, 
  Square, 
  RefreshCw, 
  Settings, 
  FileInput, 
  Search, 
  CheckSquare, 
  Sparkles, 
  Zap, 
  CheckCircle,
  TrendingUp,
  TrendingDown,
  Eye,
  MoreHorizontal,
  User,
  Clock,
  FileText,
  Target,
  AlertCircle,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';

const ArticlePipeline = () => {
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [filter, setFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  // Mock data for pipeline statistics
  const pipelineStats = [
    { stage: 'Input', count: 1247, color: 'blue', icon: FileInput, trend: 'up', change: '+12%' },
    { stage: 'Analysis', count: 23, color: 'orange', icon: Search, trend: 'stable', change: '0%' },
    { stage: 'Approval', count: 8, color: 'yellow', icon: CheckSquare, trend: 'down', change: '-5%' },
    { stage: 'Generation', count: 15, color: 'purple', icon: Sparkles, trend: 'up', change: '+8%' },
    { stage: 'Enhancement', count: 31, color: 'indigo', icon: Zap, trend: 'up', change: '+15%' },
    { stage: 'Complete', count: 892, color: 'green', icon: CheckCircle, trend: 'up', change: '+23%' }
  ];

  // Mock performance metrics
  const performanceMetrics = [
    { title: 'Processing Speed', value: '2.3 min', subtitle: 'avg per article', trend: 'up', change: '15% faster' },
    { title: 'Success Rate', value: '98.5%', subtitle: 'completion rate', trend: 'up', change: '+2.1% this week' },
    { title: 'Queue Health', value: 'Excellent', subtitle: 'system optimal', trend: 'stable', change: 'All systems green' }
  ];

  // Mock article data
  const mockArticles = [
    {
      id: 1,
      title: 'The Future of AI in Content Marketing: Trends and Predictions for 2024',
      author: 'Sarah Johnson',
      createdAt: '2 hours ago',
      readingTime: '5 min read',
      seoScore: 89,
      currentStage: 'generation',
      progress: 60
    },
    {
      id: 2,
      title: 'Complete Guide to Building Sustainable Business Models',
      author: 'Michael Chen',
      createdAt: '4 hours ago',
      readingTime: '8 min read',
      seoScore: 92,
      currentStage: 'enhancement',
      progress: 83
    },
    {
      id: 3,
      title: 'Digital Transformation Strategies for Small Businesses',
      author: 'Emma Rodriguez',
      createdAt: '6 hours ago',
      readingTime: '6 min read',
      seoScore: 85,
      currentStage: 'approval',
      progress: 50
    }
  ];

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  };

  const getStageColor = (stage: string) => {
    const colorMap: { [key: string]: string } = {
      input: 'blue',
      analysis: 'orange',
      approval: 'yellow',
      generation: 'purple',
      enhancement: 'indigo',
      complete: 'green'
    };
    return colorMap[stage] || 'gray';
  };

  const getProgressSegments = (progress: number) => {
    const segments = 6;
    const completedSegments = Math.floor((progress / 100) * segments);
    return { completed: completedSegments, total: segments };
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header Section */}
        <header className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Article Processing Pipeline</h1>
            <p className="text-purple-200">Monitor the real-time status of your articles through the processing pipeline</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-white">
              <input
                type="checkbox"
                id="autoRefresh"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="rounded"
              />
              <label htmlFor="autoRefresh" className="text-sm">Auto-refresh</label>
            </div>
            <Button
              onClick={handleRefresh}
              disabled={refreshing}
              variant="outline"
              size="sm"
              className="border-purple-400 text-purple-400 hover:bg-purple-400 hover:text-white"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </header>

        {/* Live Processing Status Bar */}
        <div className="bg-slate-800/50 backdrop-blur rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-white font-medium">Currently Processing</span>
              </div>
              <div className="text-slate-300 text-sm">3 articles in progress</div>
            </div>
            <div className="flex-1 max-w-md mx-6">
              <div className="bg-slate-700 rounded-full h-2 overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-blue-500 via-purple-500 to-green-500 rounded-full transition-all duration-500"
                  style={{ width: '40.3%' }}
                ></div>
              </div>
            </div>
            <div className="text-white text-sm font-medium">
              892/2216 completed (40.3%)
            </div>
          </div>
        </div>

        {/* Performance Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          {performanceMetrics.map((metric, index) => (
            <Card key={index} className="bg-slate-800/80 backdrop-blur border-slate-700 hover:border-purple-500 transition-all duration-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-slate-300 text-sm font-medium">{metric.title}</h3>
                  {metric.trend === 'up' ? (
                    <TrendingUp className="w-4 h-4 text-green-500" />
                  ) : metric.trend === 'down' ? (
                    <TrendingDown className="w-4 h-4 text-red-500" />
                  ) : (
                    <div className="w-4 h-4 bg-slate-500 rounded-full"></div>
                  )}
                </div>
                <div className="text-2xl font-bold text-white mb-1">{metric.value}</div>
                <div className="text-slate-400 text-xs mb-2">{metric.subtitle}</div>
                <div className="text-xs text-green-400">{metric.change}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Pipeline Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
          {pipelineStats.map((stat, index) => {
            const IconComponent = stat.icon;
            const colorClasses = {
              blue: 'bg-blue-900/80 border-blue-500 text-blue-400',
              orange: 'bg-orange-900/80 border-orange-500 text-orange-400',
              yellow: 'bg-yellow-900/80 border-yellow-500 text-yellow-400',
              purple: 'bg-purple-900/80 border-purple-500 text-purple-400',
              indigo: 'bg-indigo-900/80 border-indigo-500 text-indigo-400',
              green: 'bg-green-900/80 border-green-500 text-green-400'
            };
            
            return (
              <Card 
                key={index} 
                className={`${colorClasses[stat.color as keyof typeof colorClasses]} backdrop-blur hover:scale-105 transition-all duration-200 cursor-pointer`}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-white text-sm font-medium">{stat.stage}</h3>
                    <IconComponent className={`w-5 h-5 ${stat.color === 'blue' ? 'text-blue-400' : stat.color === 'orange' ? 'text-orange-400' : stat.color === 'yellow' ? 'text-yellow-400' : stat.color === 'purple' ? 'text-purple-400' : stat.color === 'indigo' ? 'text-indigo-400' : 'text-green-400'}`} />
                  </div>
                  <div className="text-3xl font-bold text-white mb-2">{stat.count.toLocaleString()}</div>
                  <div className="flex items-center gap-1">
                    {stat.trend === 'up' ? (
                      <TrendingUp className="w-3 h-3 text-green-400" />
                    ) : stat.trend === 'down' ? (
                      <TrendingDown className="w-3 h-3 text-red-400" />
                    ) : (
                      <div className="w-3 h-3 bg-slate-500 rounded-full"></div>
                    )}
                    <span className={`text-xs ${stat.trend === 'up' ? 'text-green-400' : stat.trend === 'down' ? 'text-red-400' : 'text-slate-400'}`}>
                      {stat.change}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Control Panel */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <Button className="bg-blue-600 hover:bg-blue-700 text-white">
              <Play className="w-4 h-4 mr-2" />
              Start Processing
            </Button>
            <Button variant="outline" className="border-orange-500 text-orange-500 hover:bg-orange-500 hover:text-white">
              <Pause className="w-4 h-4 mr-2" />
              Pause All
            </Button>
            <Button variant="outline" className="border-red-500 text-red-500 hover:bg-red-500 hover:text-white">
              <Square className="w-4 h-4 mr-2" />
              Stop All
            </Button>
          </div>
          <div className="flex items-center gap-3">
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="w-48 bg-slate-800 border-slate-600 text-white">
                <SelectValue placeholder="Filter articles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Articles</SelectItem>
                <SelectItem value="stuck">Stuck Articles</SelectItem>
                <SelectItem value="priority">High Priority</SelectItem>
                <SelectItem value="errors">With Errors</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" className="border-slate-600 text-slate-400 hover:bg-slate-700">
              <Settings className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Smart Alerts */}
        <div className="space-y-3 mb-6">
          <Alert className="bg-green-900/50 border-green-600 backdrop-blur">
            <CheckCircle2 className="h-4 w-4 text-green-400" />
            <AlertDescription className="text-green-200">
              Batch Completed Successfully - 15 articles processed in the last hour
              <Button variant="link" className="text-green-400 p-0 h-auto ml-2">View Details</Button>
            </AlertDescription>
          </Alert>
          <Alert className="bg-yellow-900/50 border-yellow-600 backdrop-blur">
            <AlertTriangle className="h-4 w-4 text-yellow-400" />
            <AlertDescription className="text-yellow-200">
              Processing Slowdown Detected - Average processing time increased by 23%
              <Button variant="link" className="text-yellow-400 p-0 h-auto ml-2">View Details</Button>
            </AlertDescription>
          </Alert>
        </div>

        {/* Enhanced Article Cards */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-white">Articles in Pipeline</h2>
          {mockArticles.map((article) => {
            const segments = getProgressSegments(article.progress);
            const stageColor = getStageColor(article.currentStage);
            
            return (
              <Card key={article.id} className="bg-slate-800/90 backdrop-blur border-slate-700 hover:border-purple-500 transition-all duration-200">
                <CardContent className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-white mb-3">{article.title}</h3>
                      
                      <div className="flex flex-wrap items-center gap-4 text-sm text-slate-300 mb-4">
                        <div className="flex items-center gap-1">
                          <User className="w-4 h-4" />
                          {article.author}
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {article.createdAt}
                        </div>
                        <div className="flex items-center gap-1">
                          <FileText className="w-4 h-4" />
                          {article.readingTime}
                        </div>
                        <div className="flex items-center gap-1">
                          <Target className="w-4 h-4" />
                          SEO Score: {article.seoScore}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 mb-4">
                        <Badge className={`${stageColor === 'blue' ? 'bg-blue-900 text-blue-300 border-blue-600' : stageColor === 'orange' ? 'bg-orange-900 text-orange-300 border-orange-600' : stageColor === 'yellow' ? 'bg-yellow-900 text-yellow-300 border-yellow-600' : stageColor === 'purple' ? 'bg-purple-900 text-purple-300 border-purple-600' : stageColor === 'indigo' ? 'bg-indigo-900 text-indigo-300 border-indigo-600' : 'bg-green-900 text-green-300 border-green-600'}`}>
                          {article.currentStage.charAt(0).toUpperCase() + article.currentStage.slice(1)}
                        </Badge>
                        <div className="text-slate-400 text-sm">{article.progress}% complete</div>
                      </div>

                      {/* Progress Visualization */}
                      <div className="mb-4">
                        <div className="flex items-center gap-1 mb-2">
                          {Array.from({ length: 6 }, (_, i) => (
                            <div
                              key={i}
                              className={`h-2 flex-1 rounded-full ${
                                i < segments.completed
                                  ? 'bg-gradient-to-r from-blue-500 to-green-500'
                                  : 'bg-slate-700'
                              }`}
                            />
                          ))}
                        </div>
                        <div className="flex justify-between text-xs text-slate-400">
                          <span>Input</span>
                          <span>Analysis</span>
                          <span>Approval</span>
                          <span>Generation</span>
                          <span>Enhancement</span>
                          <span>Complete</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white">
                        <Zap className="w-3 h-3 mr-1" />
                        Process Next
                      </Button>
                      <Button size="sm" variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-700">
                        <Eye className="w-3 h-3" />
                      </Button>
                      <Button size="sm" variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-700">
                        <Settings className="w-3 h-3" />
                      </Button>
                      <Button size="sm" variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-700">
                        <MoreHorizontal className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

      </div>
    </div>
  );
};

export default ArticlePipeline;