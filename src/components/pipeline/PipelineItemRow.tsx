import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { 
  Eye, Edit, Globe, Calendar, AlertTriangle, Archive, 
  ChevronDown, ChevronRight, Clock, BarChart3, Zap,
  Youtube, FileText, Sparkles, CheckCircle, CircleDot, XCircle
} from 'lucide-react';

interface PipelineItem {
  id: string;
  video_title: string;
  channel: string;
  status: string;
  created_at: string;
  video_url?: string;
  video_id?: string;
  priority: number;
  business_priority_score: number;
  processing_started_at?: string;
  processed_at?: string;
  quality_score?: number;
  seo_score?: number;
  estimated_traffic?: number;
  article_title?: string;
  article_length?: number;
  wordpress_status?: string;
}

interface PipelineItemRowProps {
  item: PipelineItem;
  selected: boolean;
  onSelect: (selected: boolean) => void;
}

const PipelineItemRow: React.FC<PipelineItemRowProps> = ({ item, selected, onSelect }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'processing':
        return <CircleDot className="w-4 h-4 text-blue-400 animate-pulse" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-400" />;
      default:
        return <CircleDot className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      pending: 'bg-gray-500/20 text-gray-400',
      processing: 'bg-blue-500/20 text-blue-400',
      completed: 'bg-green-500/20 text-green-400',
      error: 'bg-red-500/20 text-red-400'
    };
    
    return variants[status] || variants.pending;
  };

  const getPipelineProgress = () => {
    const stages = [
      { id: 'detected', label: '🎬', name: 'Video Detected', completed: true },
      { id: 'analyzed', label: '📝', name: 'Summary Created', completed: item.status !== 'pending' },
      { id: 'generated', label: '✍️', name: 'Article Generated', completed: item.status === 'completed' || item.status === 'published' },
      { id: 'published', label: '🌐', name: 'Published', completed: item.wordpress_status === 'published' }
    ];

    return stages;
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    return 'Just now';
  };

  const stages = getPipelineProgress();
  const completedStages = stages.filter(s => s.completed).length;
  const progressPercentage = (completedStages / stages.length) * 100;

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-colors">
      <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
        <CollapsibleTrigger asChild>
          <CardContent className="p-4 cursor-pointer">
            <div className="flex items-center gap-4">
              {/* Selection Checkbox */}
              <Checkbox
                checked={selected}
                onCheckedChange={onSelect}
                onClick={(e) => e.stopPropagation()}
                className="border-white/20"
              />

              {/* Pipeline Status Visual */}
              <div className="flex-shrink-0 w-48">
                <div className="flex items-center gap-2 mb-2">
                  {stages.map((stage, index) => (
                    <React.Fragment key={stage.id}>
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                        stage.completed 
                          ? 'bg-green-500/20 text-green-400' 
                          : index === completedStages 
                            ? 'bg-blue-500/20 text-blue-400' 
                            : 'bg-gray-500/20 text-gray-400'
                      }`}>
                        {stage.completed ? '✅' : stage.id === 'analyzed' && item.status === 'processing' ? '🔄' : '⚪'}
                      </div>
                      {index < stages.length - 1 && (
                        <div className={`w-6 h-0.5 ${
                          stage.completed ? 'bg-green-400' : 'bg-gray-500'
                        }`} />
                      )}
                    </React.Fragment>
                  ))}
                </div>
                <div className="text-xs text-gray-400">
                  Progress: {Math.round(progressPercentage)}% ({completedStages}/{stages.length} stages)
                </div>
              </div>

              {/* Video Source Info */}
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Youtube className="w-4 h-4 text-red-400" />
                  <span className="text-sm text-gray-400">{item.channel}</span>
                  <Badge className={getStatusBadge(item.status)}>
                    {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                  </Badge>
                </div>
                <h3 className="text-white font-medium mb-1 line-clamp-1">{item.video_title}</h3>
                <div className="flex items-center gap-4 text-xs text-gray-400">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {formatTimeAgo(item.created_at)}
                  </span>
                  {item.quality_score && (
                    <span className="flex items-center gap-1">
                      <BarChart3 className="w-3 h-3" />
                      Quality: {item.quality_score.toFixed(1)}/10
                    </span>
                  )}
                  {item.seo_score && (
                    <span className="flex items-center gap-1">
                      <Zap className="w-3 h-3" />
                      SEO: {Math.round(item.seo_score)}/100
                    </span>
                  )}
                </div>
              </div>

              {/* Article Progress */}
              <div className="w-64">
                <div className="text-sm text-white mb-1">
                  {item.status === 'completed' ? 'Article Generated' : 
                   item.status === 'processing' ? 'Processing...' : 'Pending'}
                </div>
                {item.article_length && (
                  <div className="text-xs text-gray-400 mb-2">
                    {item.article_length.toLocaleString()} words
                  </div>
                )}
                {item.estimated_traffic && (
                  <div className="text-xs text-purple-400">
                    Est. {item.estimated_traffic.toLocaleString()} monthly visits
                  </div>
                )}
              </div>

              {/* Quick Actions */}
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    // Handle preview
                  }}
                  className="h-8 w-8 p-0 text-gray-400 hover:text-white hover:bg-white/10"
                >
                  <Eye className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    // Handle edit
                  }}
                  className="h-8 w-8 p-0 text-gray-400 hover:text-white hover:bg-white/10"
                >
                  <Edit className="w-4 h-4" />
                </Button>
                {item.status === 'completed' && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      // Handle publish
                    }}
                    className="h-8 w-8 p-0 text-gray-400 hover:text-green-400 hover:bg-green-500/10"
                  >
                    <Globe className="w-4 h-4" />
                  </Button>
                )}
                
                {/* Expand/Collapse Toggle */}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 text-gray-400 hover:text-white hover:bg-white/10"
                >
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </CollapsibleTrigger>

        {/* Expanded Details */}
        <CollapsibleContent>
          <div className="px-4 pb-4 border-t border-white/10">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-4">
              {/* Video Source Details */}
              <div>
                <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                  <Youtube className="w-4 h-4 text-red-400" />
                  Video Source
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Channel:</span>
                    <span className="text-white">{item.channel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Published:</span>
                    <span className="text-white">{formatTimeAgo(item.created_at)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Priority:</span>
                    <Badge className="bg-purple-500/20 text-purple-400">
                      {item.business_priority_score}/100
                    </Badge>
                  </div>
                  {item.video_url && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(item.video_url, '_blank')}
                      className="w-full mt-2 bg-white/10 border-white/20 text-white hover:bg-white/20"
                    >
                      <Youtube className="w-4 h-4 mr-2" />
                      Watch Video
                    </Button>
                  )}
                </div>
              </div>

              {/* Processing Details */}
              <div>
                <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-400" />
                  Processing Status
                </h4>
                <div className="space-y-2 text-sm">
                  {item.quality_score && (
                    <div className="flex justify-between">
                      <span className="text-gray-400">Quality Score:</span>
                      <span className="text-green-400 font-medium">{item.quality_score.toFixed(1)}/10</span>
                    </div>
                  )}
                  {item.seo_score && (
                    <div className="flex justify-between">
                      <span className="text-gray-400">SEO Score:</span>
                      <span className="text-blue-400 font-medium">{Math.round(item.seo_score)}/100</span>
                    </div>
                  )}
                  {item.processing_started_at && (
                    <div className="flex justify-between">
                      <span className="text-gray-400">Started:</span>
                      <span className="text-white">{formatTimeAgo(item.processing_started_at)}</span>
                    </div>
                  )}
                  {item.processed_at && (
                    <div className="flex justify-between">
                      <span className="text-gray-400">Completed:</span>
                      <span className="text-white">{formatTimeAgo(item.processed_at)}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Article Details */}
              <div>
                <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-green-400" />
                  Article Status
                </h4>
                <div className="space-y-2 text-sm">
                  {item.article_title && (
                    <div>
                      <span className="text-gray-400">Title:</span>
                      <p className="text-white text-sm mt-1 line-clamp-2">{item.article_title}</p>
                    </div>
                  )}
                  {item.article_length && (
                    <div className="flex justify-between">
                      <span className="text-gray-400">Length:</span>
                      <span className="text-white">{item.article_length.toLocaleString()} words</span>
                    </div>
                  )}
                  {item.estimated_traffic && (
                    <div className="flex justify-between">
                      <span className="text-gray-400">Est. Traffic:</span>
                      <span className="text-purple-400 font-medium">
                        {item.estimated_traffic.toLocaleString()}/month
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Actions Row */}
            <div className="flex items-center gap-2 mt-6 pt-4 border-t border-white/10">
              <Button
                variant="outline"
                size="sm"
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                <Eye className="w-4 h-4 mr-2" />
                Preview Article
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                <Edit className="w-4 h-4 mr-2" />
                Edit Content
              </Button>
              {item.status === 'completed' && (
                <>
                  <Button
                    size="sm"
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    <Globe className="w-4 h-4 mr-2" />
                    Publish Now
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                  >
                    <Calendar className="w-4 h-4 mr-2" />
                    Schedule
                  </Button>
                </>
              )}
              {item.status === 'error' && (
                <Button
                  variant="outline"
                  size="sm"
                  className="bg-orange-500/20 border-orange-500/20 text-orange-400 hover:bg-orange-500/30"
                >
                  <AlertTriangle className="w-4 h-4 mr-2" />
                  Review Issues
                </Button>
              )}
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
};

export default PipelineItemRow;