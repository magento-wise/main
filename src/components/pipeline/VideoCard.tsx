
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Play, Loader, Eye, AlertTriangle, Calendar, MoreVertical } from 'lucide-react';

interface Video {
  id: number;
  title: string;
  channel: string;
  duration: string;
  status: string;
  progress?: number;
  seoScore?: number;
  readabilityScore?: number;
  publishDate?: string;
  thumbnail: string;
}

interface VideoCardProps {
  video: Video;
}

const VideoCard = ({ video }: VideoCardProps) => {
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

  const renderThumbnailIcon = () => {
    switch (video.status) {
      case 'ready':
        return (
          <div className="group">
            <Play className="w-8 h-8 text-white opacity-80 group-hover:opacity-100 transition-opacity" />
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <MoreVertical className="w-4 h-4 text-white" />
            </div>
          </div>
        );
      case 'extracting':
      case 'generating':
        return <Loader className="w-6 h-6 text-white animate-spin" />;
      case 'review':
        return <Eye className="w-6 h-6 text-white" />;
      case 'needs-review':
        return <AlertTriangle className="w-6 h-6 text-white" />;
      case 'scheduled':
        return <Calendar className="w-6 h-6 text-white" />;
      case 'publishing':
        return <Loader className="w-6 h-6 text-white animate-spin" />;
      default:
        return <Play className="w-6 h-6 text-white" />;
    }
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg cursor-grab active:cursor-grabbing">
      <CardContent className="p-4">
        <div className={`w-full h-24 ${getThumbnailClass(video.thumbnail)} rounded-lg mb-3 flex items-center justify-center relative`}>
          {renderThumbnailIcon()}
        </div>
        <div className="space-y-2">
          <h4 className="text-white text-sm font-medium line-clamp-2">{video.title}</h4>
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>{video.channel}</span>
            <span>{video.duration}</span>
          </div>
          
          {video.progress !== undefined && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-gray-400">
                <span>{video.status === 'extracting' ? 'Extracting' : video.status === 'generating' ? 'Generating' : 'Publishing'}</span>
                <span>{video.progress}%</span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all duration-300 ${
                    video.status === 'extracting' 
                      ? 'bg-gradient-to-r from-blue-500 to-purple-500 animate-pulse'
                      : video.status === 'generating'
                      ? 'bg-gradient-to-r from-purple-500 to-pink-500'
                      : 'bg-gradient-to-r from-green-500 to-emerald-500 animate-pulse'
                  }`}
                  style={{ width: `${video.progress}%` }}
                ></div>
              </div>
            </div>
          )}
          
          {video.seoScore !== undefined && video.readabilityScore !== undefined && (
            <div className="flex justify-between">
              <Badge className="bg-green-500/20 text-green-400 text-xs">SEO: {video.seoScore}</Badge>
              <Badge className="bg-blue-500/20 text-blue-400 text-xs">Read: {video.readabilityScore}</Badge>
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
  );
};

export default VideoCard;
