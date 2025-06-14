
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Play, 
  Clock, 
  Zap, 
  Eye, 
  Calendar, 
  Plus, 
  Search, 
  Filter,
  MoreVertical,
  CheckCircle,
  AlertTriangle,
  Loader,
  Settings
} from 'lucide-react';

const PipelineDashboard = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChannel, setSelectedChannel] = useState('all');

  // Mock data for the pipeline stages
  const pipelineData = {
    videoInput: [
      {
        id: 1,
        title: 'Advanced SEO Strategies for 2024',
        channel: 'SEO Mastery',
        duration: '12:45',
        status: 'ready',
        thumbnail: 'gradient-red'
      },
      {
        id: 2,
        title: 'Content Marketing Trends',
        channel: 'Marketing Pro',
        duration: '8:30',
        status: 'ready',
        thumbnail: 'gradient-purple'
      }
    ],
    transcriptExtraction: [
      {
        id: 3,
        title: 'YouTube Algorithm Secrets',
        channel: 'Creator Hub',
        duration: '15:22',
        status: 'extracting',
        progress: 65,
        thumbnail: 'gradient-orange'
      }
    ],
    aiGeneration: [
      {
        id: 4,
        title: 'Social Media Analytics Deep Dive',
        channel: 'Data Insights',
        duration: '10:15',
        status: 'generating',
        progress: 80,
        thumbnail: 'gradient-purple-pink'
      }
    ],
    qualityReview: [
      {
        id: 5,
        title: 'Email Marketing Best Practices',
        channel: 'Email Expert',
        duration: '9:45',
        status: 'review',
        seoScore: 92,
        readabilityScore: 88,
        thumbnail: 'gradient-emerald'
      },
      {
        id: 6,
        title: 'Conversion Rate Optimization',
        channel: 'CRO Master',
        duration: '11:30',
        status: 'needs-review',
        seoScore: 76,
        readabilityScore: 82,
        thumbnail: 'gradient-amber'
      }
    ],
    publishing: [
      {
        id: 7,
        title: 'Brand Authority Building',
        channel: 'Authority Expert',
        duration: '13:20',
        status: 'scheduled',
        publishDate: '2024-01-15 10:00',
        thumbnail: 'gradient-indigo'
      },
      {
        id: 8,
        title: 'Content Distribution Strategies',
        channel: 'Content King',
        duration: '7:50',
        status: 'publishing',
        progress: 45,
        thumbnail: 'gradient-green'
      }
    ]
  };

  const getThumbnailClass = (thumbnail: string) => {
    const classes = {
      'gradient-red': 'bg-gradient-to-br from-red-500 to-red-700',
      'gradient-purple': 'bg-gradient-to-br from-purple-500 to-purple-700',
      'gradient-orange': 'bg-gradient-to-br from-orange-500 to-orange-700',
      'gradient-purple-pink': 'bg-gradient-to-br from-purple-500 to-pink-600',
      'gradient-emerald': 'bg-gradient-to-br from-emerald-500 to-emerald-700',
      'gradient-amber': 'bg-gradient-to-br from-amber-500 to-amber-700',
      'gradient-indigo': 'bg-gradient-to-br from-indigo-500 to-indigo-700',
      'gradient-green': 'bg-gradient-to-br from-green-500 to-green-700'
    };
    return classes[thumbnail] || classes['gradient-purple'];
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      'ready': <Badge className="bg-green-500/20 text-green-400 border-green-500/20">Ready</Badge>,
      'extracting': <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/20 animate-pulse">Extracting...</Badge>,
      'generating': <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/20 animate-pulse">Generating...</Badge>,
      'review': <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/20">Review</Badge>,
      'needs-review': <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/20">Needs Review</Badge>,
      'scheduled': <Badge className="bg-indigo-500/20 text-indigo-400 border-indigo-500/20">Scheduled</Badge>,
      'publishing': <Badge className="bg-green-500/20 text-green-400 border-green-500/20 animate-pulse">Publishing...</Badge>
    };
    return badges[status] || badges['ready'];
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      {/* Header Section */}
      <div className="mb-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">Content Generation Pipeline</h1>
            <p className="text-gray-300 text-lg">Transform YouTube videos into authority-building articles</p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3">
            <Button className="bg-blue-600 hover:bg-blue-700 text-white">
              <Plus className="w-4 h-4 mr-2" />
              Add YouTube URL
            </Button>
            <Button variant="outline" className="border-white/20 text-white hover:bg-white/10">
              Fetch Latest Videos
            </Button>
            <Button variant="outline" className="border-white/20 text-white hover:bg-white/10">
              Bulk Process
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">In Progress</p>
                  <p className="text-2xl font-bold text-white">8</p>
                </div>
                <Clock className="w-8 h-8 text-blue-400" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Completed Today</p>
                  <p className="text-2xl font-bold text-white">24</p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-400" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Avg Process Time</p>
                  <p className="text-2xl font-bold text-white">3.2min</p>
                </div>
                <Zap className="w-8 h-8 text-purple-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filter */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search videos..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white/5 border-white/20 text-white placeholder-gray-400"
            />
          </div>
          <Button variant="outline" className="border-white/20 text-white hover:bg-white/10">
            <Filter className="w-4 h-4 mr-2" />
            Channel Filter
          </Button>
        </div>
      </div>

      {/* Pipeline Kanban Board */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6 mb-8">
        {/* Stage 1: Video Input */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white flex items-center">
              <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
              Video Input
            </h3>
            <Badge className="bg-blue-500/20 text-blue-400">{pipelineData.videoInput.length}</Badge>
          </div>
          
          {pipelineData.videoInput.map((video) => (
            <Card key={video.id} className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg cursor-grab active:cursor-grabbing">
              <CardContent className="p-4">
                <div className={`w-full h-24 ${getThumbnailClass(video.thumbnail)} rounded-lg mb-3 flex items-center justify-center group`}>
                  <Play className="w-8 h-8 text-white opacity-80 group-hover:opacity-100 transition-opacity" />
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <MoreVertical className="w-4 h-4 text-white" />
                  </div>
                </div>
                <div className="space-y-2">
                  <h4 className="text-white text-sm font-medium line-clamp-2">{video.title}</h4>
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <span>{video.channel}</span>
                    <span>{video.duration}</span>
                  </div>
                  {getStatusBadge(video.status)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Stage 2: Transcript Extraction */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white flex items-center">
              <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
              Transcript Extraction
            </h3>
            <Badge className="bg-yellow-500/20 text-yellow-400">{pipelineData.transcriptExtraction.length}</Badge>
          </div>
          
          {pipelineData.transcriptExtraction.map((video) => (
            <Card key={video.id} className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
              <CardContent className="p-4">
                <div className={`w-full h-24 ${getThumbnailClass(video.thumbnail)} rounded-lg mb-3 flex items-center justify-center relative`}>
                  <Loader className="w-6 h-6 text-white animate-spin" />
                </div>
                <div className="space-y-2">
                  <h4 className="text-white text-sm font-medium line-clamp-2">{video.title}</h4>
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <span>{video.channel}</span>
                    <span>{video.duration}</span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-gray-400">
                      <span>Extracting</span>
                      <span>{video.progress}%</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div 
                        className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-300 animate-pulse"
                        style={{ width: `${video.progress}%` }}
                      ></div>
                    </div>
                  </div>
                  {getStatusBadge(video.status)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Stage 3: AI Content Generation */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white flex items-center">
              <div className="w-3 h-3 bg-purple-500 rounded-full mr-2"></div>
              AI Generation
            </h3>
            <Badge className="bg-purple-500/20 text-purple-400">{pipelineData.aiGeneration.length}</Badge>
          </div>
          
          {pipelineData.aiGeneration.map((video) => (
            <Card key={video.id} className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
              <CardContent className="p-4">
                <div className={`w-full h-24 ${getThumbnailClass(video.thumbnail)} rounded-lg mb-3 flex items-center justify-center relative`}>
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-white rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
                <div className="space-y-2">
                  <h4 className="text-white text-sm font-medium line-clamp-2">{video.title}</h4>
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <span>{video.channel}</span>
                    <span>{video.duration}</span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-gray-400">
                      <span>Generating</span>
                      <span>{video.progress}%</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div 
                        className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${video.progress}%` }}
                      ></div>
                    </div>
                  </div>
                  {getStatusBadge(video.status)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Stage 4: Quality Review */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white flex items-center">
              <div className="w-3 h-3 bg-orange-500 rounded-full mr-2"></div>
              Quality Review
            </h3>
            <Badge className="bg-orange-500/20 text-orange-400">{pipelineData.qualityReview.length}</Badge>
          </div>
          
          {pipelineData.qualityReview.map((video) => (
            <Card key={video.id} className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
              <CardContent className="p-4">
                <div className={`w-full h-24 ${getThumbnailClass(video.thumbnail)} rounded-lg mb-3 flex items-center justify-center`}>
                  {video.status === 'review' ? (
                    <Eye className="w-6 h-6 text-white" />
                  ) : (
                    <AlertTriangle className="w-6 h-6 text-white" />
                  )}
                </div>
                <div className="space-y-2">
                  <h4 className="text-white text-sm font-medium line-clamp-2">{video.title}</h4>
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <span>{video.channel}</span>
                    <span>{video.duration}</span>
                  </div>
                  <div className="flex justify-between">
                    <Badge className="bg-green-500/20 text-green-400 text-xs">SEO: {video.seoScore}</Badge>
                    <Badge className="bg-blue-500/20 text-blue-400 text-xs">Read: {video.readabilityScore}</Badge>
                  </div>
                  {getStatusBadge(video.status)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Stage 5: Publishing */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white flex items-center">
              <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
              Publishing
            </h3>
            <Badge className="bg-green-500/20 text-green-400">{pipelineData.publishing.length}</Badge>
          </div>
          
          {pipelineData.publishing.map((video) => (
            <Card key={video.id} className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
              <CardContent className="p-4">
                <div className={`w-full h-24 ${getThumbnailClass(video.thumbnail)} rounded-lg mb-3 flex items-center justify-center`}>
                  {video.status === 'scheduled' ? (
                    <Calendar className="w-6 h-6 text-white" />
                  ) : (
                    <Loader className="w-6 h-6 text-white animate-spin" />
                  )}
                </div>
                <div className="space-y-2">
                  <h4 className="text-white text-sm font-medium line-clamp-2">{video.title}</h4>
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <span>{video.channel}</span>
                    <span>{video.duration}</span>
                  </div>
                  {video.status === 'publishing' && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-gray-400">
                        <span>Publishing</span>
                        <span>{video.progress}%</span>
                      </div>
                      <div className="w-full bg-gray-700 rounded-full h-2">
                        <div 
                          className="bg-gradient-to-r from-green-500 to-emerald-500 h-2 rounded-full transition-all duration-300 animate-pulse"
                          style={{ width: `${video.progress}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                  {video.publishDate && (
                    <p className="text-xs text-gray-400">
                      {new Date(video.publishDate).toLocaleString()}
                    </p>
                  )}
                  {getStatusBadge(video.status)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Bottom Status Bar */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10 fixed bottom-4 left-4 right-4 mx-auto max-w-6xl">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-6 text-sm text-gray-300">
              <span>Pipeline Status: <span className="text-green-400">Healthy</span></span>
              <span>Processing: <span className="text-blue-400">3 items</span></span>
              <span>Queue: <span className="text-purple-400">12 pending</span></span>
            </div>
            <div className="flex items-center space-x-2">
              <Button size="sm" variant="outline" className="border-white/20 text-white hover:bg-white/10">
                <Settings className="w-4 h-4 mr-2" />
                Pipeline Settings
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PipelineDashboard;
