
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Eye, 
  CheckCircle, 
  RotateCw, 
  Send,
  Search, 
  Filter,
  Plus,
  MoreVertical,
  ArrowRight,
  Zap,
  Clock,
  Target
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const ContentPipelineDashboard = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  // Track mouse position for reactive background
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const pipelineStages = [
    { name: 'Preview Ready', count: 4, icon: Eye, color: 'slate' },
    { name: 'Approved', count: 3, icon: CheckCircle, color: 'emerald' },
    { name: 'Generating', count: 2, icon: RotateCw, color: 'blue', isActive: true },
    { name: 'Published', count: 12, icon: Send, color: 'green' }
  ];

  const articles = [
    { 
      id: 1,
      title: "Marketing Strategies 2025", 
      status: "Generating", 
      progress: 65, 
      timeInStage: "63m", 
      priority: "high" 
    },
    { 
      id: 2,
      title: "Content Creation Best Practices", 
      status: "Approved", 
      progress: 100, 
      timeInStage: "2h 15m", 
      priority: "medium" 
    },
    { 
      id: 3,
      title: "SEO Optimization Guide", 
      status: "Preview Ready", 
      progress: 0, 
      timeInStage: "45m", 
      priority: "high" 
    },
    { 
      id: 4,
      title: "Social Media Trends", 
      status: "Published", 
      progress: 100, 
      timeInStage: "3h 22m", 
      priority: "low" 
    },
    { 
      id: 5,
      title: "Email Marketing Automation", 
      status: "Generating", 
      progress: 32, 
      timeInStage: "1h 8m", 
      priority: "medium" 
    }
  ];

  const getStageColorClasses = (color: string, isActive: boolean = false) => {
    const baseClasses = {
      slate: 'bg-slate-500/20 border-slate-400/30 text-slate-200',
      emerald: 'bg-emerald-500/20 border-emerald-400/30 text-emerald-200',
      blue: 'bg-blue-500/20 border-blue-400/30 text-blue-200',
      green: 'bg-green-500/20 border-green-400/30 text-green-200'
    };
    
    const activeGlow = {
      slate: '',
      emerald: '',
      blue: 'shadow-blue-500/50 shadow-lg animate-pulse',
      green: ''
    };

    return `${baseClasses[color]} ${isActive ? activeGlow[color] : ''}`;
  };

  const getPriorityBadgeColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-500/20 text-red-300 border-red-500/30';
      case 'medium': return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
      case 'low': return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
      default: return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Preview Ready': return 'text-slate-300';
      case 'Approved': return 'text-emerald-300';
      case 'Generating': return 'text-blue-300';
      case 'Published': return 'text-green-300';
      default: return 'text-gray-300';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 relative overflow-hidden">
      {/* Mouse-reactive background */}
      <div 
        className="absolute inset-0 opacity-30 pointer-events-none"
        style={{
          background: `radial-gradient(600px circle at ${mousePos.x}px ${mousePos.y}px, rgba(59, 130, 246, 0.1), transparent 40%)`
        }}
      />

      {/* Floating particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-blue-400/40 rounded-full animate-pulse"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
              animationDuration: `${2 + Math.random() * 2}s`
            }}
          />
        ))}
      </div>

      <div className="relative z-10 container mx-auto p-6 space-y-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">Content Pipeline</h1>
            <p className="text-slate-300 text-lg">Real-time article generation flow</p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3">
            <Button className="bg-blue-600/80 hover:bg-blue-700/80 backdrop-blur-sm border border-blue-500/30">
              <Plus className="w-4 h-4 mr-2" />
              New Article
            </Button>
            <Button variant="outline" className="border-slate-500/30 bg-slate-800/50 hover:bg-slate-700/50 text-slate-200 backdrop-blur-sm">
              <Zap className="w-4 h-4 mr-2" />
              Batch Process
            </Button>
          </div>
        </div>

        {/* Pipeline Stages */}
        <Card className="bg-slate-800/30 backdrop-blur-xl border-slate-700/50 overflow-hidden">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Target className="w-5 h-5 text-blue-400" />
              Production Pipeline
            </CardTitle>
            <CardDescription className="text-slate-300">
              Live content generation workflow
            </CardDescription>
          </CardHeader>
          <CardContent className="p-8">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 relative">
              {pipelineStages.map((stage, index) => {
                const Icon = stage.icon;
                const isActive = stage.isActive;
                
                return (
                  <React.Fragment key={stage.name}>
                    {/* Stage Card */}
                    <div className={`
                      relative p-6 rounded-2xl border backdrop-blur-sm transition-all duration-300
                      hover:scale-105 hover:shadow-2xl cursor-pointer
                      ${getStageColorClasses(stage.color, isActive)}
                      ${isActive ? 'animate-pulse' : ''}
                    `}>
                      <div className="flex items-center justify-between mb-4">
                        <Icon className={`w-8 h-8 ${isActive ? 'animate-spin' : ''}`} />
                        <Badge className={`${getStageColorClasses(stage.color)} px-3 py-1 font-bold text-lg`}>
                          {stage.count}
                        </Badge>
                      </div>
                      
                      <h3 className="font-semibold text-lg mb-2">{stage.name}</h3>
                      
                      {isActive && (
                        <div className="mt-4">
                          <div className="flex justify-between text-sm mb-2">
                            <span>Processing</span>
                            <span>65%</span>
                          </div>
                          <div className="w-full bg-slate-700/50 rounded-full h-2 overflow-hidden">
                            <div 
                              className="h-full bg-gradient-to-r from-blue-500 to-blue-400 rounded-full relative overflow-hidden animate-shimmer"
                              style={{ width: '65%' }}
                            >
                              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Animated Arrow Connector */}
                    {index < pipelineStages.length - 1 && (
                      <div className="hidden lg:flex items-center justify-center relative">
                        <div className="w-full h-0.5 bg-gradient-to-r from-slate-600 to-slate-500 relative overflow-hidden">
                          {/* Flowing dots */}
                          <div className="absolute inset-0">
                            <div className="w-2 h-2 bg-blue-400 rounded-full absolute top-1/2 transform -translate-y-1/2 animate-pipeline-flow" 
                                 style={{ animationDelay: '0s' }} />
                            <div className="w-2 h-2 bg-emerald-400 rounded-full absolute top-1/2 transform -translate-y-1/2 animate-pipeline-flow" 
                                 style={{ animationDelay: '1s' }} />
                            <div className="w-2 h-2 bg-purple-400 rounded-full absolute top-1/2 transform -translate-y-1/2 animate-pipeline-flow" 
                                 style={{ animationDelay: '2s' }} />
                          </div>
                        </div>
                        <ArrowRight className="w-6 h-6 text-slate-400 bg-slate-900 rounded-full p-1 absolute" />
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Articles Table */}
        <Card className="bg-slate-800/30 backdrop-blur-xl border-slate-700/50">
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle className="text-white flex items-center gap-2">
                  <Clock className="w-5 h-5 text-emerald-400" />
                  Active Articles
                </CardTitle>
                <CardDescription className="text-slate-300">
                  Real-time article production status
                </CardDescription>
              </div>
              
              <div className="flex gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <Input
                    placeholder="Search articles..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-slate-700/50 border-slate-600/50 text-white placeholder-slate-400 backdrop-blur-sm"
                  />
                </div>
                <Button variant="outline" size="icon" className="border-slate-600/50 bg-slate-700/50 hover:bg-slate-600/50 text-slate-200">
                  <Filter className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="border-slate-700/50 hover:bg-slate-700/20">
                  <TableHead className="text-slate-300 font-semibold">Article Title</TableHead>
                  <TableHead className="text-slate-300 font-semibold">Status</TableHead>
                  <TableHead className="text-slate-300 font-semibold">Progress</TableHead>
                  <TableHead className="text-slate-300 font-semibold">Time in Stage</TableHead>
                  <TableHead className="text-slate-300 font-semibold">Priority</TableHead>
                  <TableHead className="text-slate-300 font-semibold">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {articles.map((article) => (
                  <TableRow 
                    key={article.id} 
                    className="border-slate-700/50 hover:bg-slate-700/20 hover:scale-[1.01] transition-all duration-200 cursor-pointer"
                  >
                    <TableCell className="text-white font-medium">{article.title}</TableCell>
                    <TableCell>
                      <Badge className={`${getStatusColor(article.status)} bg-transparent border`}>
                        {article.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-24 bg-slate-700/50 rounded-full h-2 overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${
                              article.status === 'Generating' 
                                ? 'bg-gradient-to-r from-blue-500 to-blue-400 animate-shimmer' 
                                : article.progress === 100 
                                  ? 'bg-gradient-to-r from-green-500 to-green-400'
                                  : 'bg-gradient-to-r from-slate-500 to-slate-400'
                            }`}
                            style={{ width: `${article.progress}%` }}
                          >
                            {article.status === 'Generating' && (
                              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
                            )}
                          </div>
                        </div>
                        <span className="text-slate-300 text-sm font-medium">{article.progress}%</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-slate-300">{article.timeInStage}</TableCell>
                    <TableCell>
                      <Badge className={`${getPriorityBadgeColor(article.priority)} border hover:scale-110 transition-transform`}>
                        {article.priority}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" className="text-slate-400 hover:text-white hover:bg-slate-700/50">
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ContentPipelineDashboard;
