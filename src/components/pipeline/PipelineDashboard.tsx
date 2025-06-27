
import React, { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, Play, Clock, Eye, CheckCircle, RotateCw, AlertTriangle, Calendar, Send } from 'lucide-react';
import PipelineHeader from './PipelineHeader';
import StatsCards from './StatsCards';
import PipelineStageCard from './PipelineStageCard';
import VideoCard from './VideoCard';
import StatusBar from './StatusBar';

const PipelineDashboard = () => {
  const [searchQuery, setSearchQuery] = useState('');

  // Mock data for the pipeline stages
  const pipelineStages = [
    { name: 'Video Input', count: 2, icon: Play, color: 'blue' },
    { name: 'Transcript Extraction', count: 1, icon: Clock, color: 'yellow' },
    { name: 'AI Content Generation', count: 1, icon: RotateCw, color: 'purple' },
    { name: 'Quality Review', count: 2, icon: Eye, color: 'orange' },
    { name: 'Publishing', count: 2, icon: Send, color: 'green' }
  ];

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <PipelineHeader searchQuery={searchQuery} onSearchChange={setSearchQuery} />
      <StatsCards />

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
            <VideoCard key={video.id} video={video} />
          ))}
        </div>

        {/* Arrow Connector */}
        <div className="hidden xl:flex items-center justify-center relative">
          <div className="w-full h-0.5 bg-gradient-to-r from-slate-600 to-slate-500 relative overflow-hidden">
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
            <VideoCard key={video.id} video={video} />
          ))}
        </div>

        {/* Arrow Connector */}
        <div className="hidden xl:flex items-center justify-center relative">
          <div className="w-full h-0.5 bg-gradient-to-r from-slate-600 to-slate-500 relative overflow-hidden">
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
            <VideoCard key={video.id} video={video} />
          ))}
        </div>

        {/* Arrow Connector */}
        <div className="hidden xl:flex items-center justify-center relative">
          <div className="w-full h-0.5 bg-gradient-to-r from-slate-600 to-slate-500 relative overflow-hidden">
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
            <VideoCard key={video.id} video={video} />
          ))}
        </div>

        {/* Arrow Connector */}
        <div className="hidden xl:flex items-center justify-center relative">
          <div className="w-full h-0.5 bg-gradient-to-r from-slate-600 to-slate-500 relative overflow-hidden">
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
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
      </div>

      <StatusBar />
    </div>
  );
};

export default PipelineDashboard;
