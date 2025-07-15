import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  Eye,
  FileText,
  Send,
  Check,
  ChevronRight,
  ArrowDown,
  Clock,
  Play
} from 'lucide-react';
import { WorkflowItem } from '@/hooks/useContentWorkflowData';

interface LinearFlowPipelineProps {
  groupedItems: Record<string, WorkflowItem[]>;
  onStageClick: (stage: string) => void;
  getStatusBadge: (status: string, stage: string) => React.ReactNode;
}

const LinearFlowPipeline: React.FC<LinearFlowPipelineProps> = ({
  groupedItems,
  onStageClick,
  getStatusBadge
}) => {
  // 4-Stage Pipeline Configuration with enhanced theming
  const stageConfig = {
    awaiting_review: {
      title: 'Awaiting Review',
      icon: Eye,
      color: 'blue',
      bgClass: 'bg-gradient-to-br from-blue-500/20 to-blue-600/10 border-blue-500/30 hover:border-blue-400/50 hover:shadow-blue-500/20',
      textClass: 'text-blue-300',
      glowClass: 'hover:shadow-lg hover:shadow-blue-500/25',
      description: 'Article previews ready for approval',
      emoji: '👁️',
      gradient: 'from-blue-400 to-blue-600'
    },
    final_approval: {
      title: 'Awaiting Final Approval',
      icon: FileText,
      color: 'amber',
      bgClass: 'bg-gradient-to-br from-amber-500/20 to-amber-600/10 border-amber-500/30 hover:border-amber-400/50 hover:shadow-amber-500/20',
      textClass: 'text-amber-300',
      glowClass: 'hover:shadow-lg hover:shadow-amber-500/25',
      description: 'Generated articles ready for final review',
      emoji: '📖',
      gradient: 'from-amber-400 to-amber-600'
    },
    publishing_queue: {
      title: 'Publishing Queue',
      icon: Send,
      color: 'green',
      bgClass: 'bg-gradient-to-br from-green-500/20 to-green-600/10 border-green-500/30 hover:border-green-400/50 hover:shadow-green-500/20',
      textClass: 'text-green-300',
      glowClass: 'hover:shadow-lg hover:shadow-green-500/25',
      description: 'Approved articles ready for publishing',
      emoji: '🚀',
      gradient: 'from-green-400 to-green-600'
    },
    published: {
      title: 'Recently Published',
      icon: Check,
      color: 'purple',
      bgClass: 'bg-gradient-to-br from-purple-500/20 to-purple-600/10 border-purple-500/30 hover:border-purple-400/50 hover:shadow-purple-500/20',
      textClass: 'text-purple-300',
      glowClass: 'hover:shadow-lg hover:shadow-purple-500/25',
      description: 'Successfully published articles',
      emoji: '✅',
      gradient: 'from-purple-400 to-purple-600'
    }
  };

  const stages = Object.keys(stageConfig);

  return (
    <TooltipProvider>
      <div className="w-full max-w-full">
        {/* Add CSS for animations */}
        <style>{`
          @keyframes flowRight {
            0% { 
              transform: translateX(-100%);
              opacity: 0.3;
            }
            50% { 
              opacity: 1;
            }
            100% { 
              transform: translateX(200%);
              opacity: 0.3;
            }
          }
          
          @keyframes flowDown {
            0% { 
              transform: translateY(-100%);
              opacity: 0.3;
            }
            50% { 
              opacity: 1;
            }
            100% { 
              transform: translateY(200%);
              opacity: 0.3;
            }
          }
          
          @keyframes staggerIn {
            0% {
              opacity: 0;
              transform: translateY(20px) scale(0.95);
            }
            100% {
              opacity: 1;
              transform: translateY(0) scale(1);
            }
          }
          
          .stage-card {
            animation: staggerIn 0.6s ease-out forwards;
          }
          
          .flow-arrow-horizontal {
            animation: flowRight 3s ease-in-out infinite;
          }
          
          .flow-arrow-vertical {
            animation: flowDown 3s ease-in-out infinite;
          }
        `}</style>

        {/* Desktop: Horizontal Pipeline */}
        <div className="hidden md:block">
          <div className="relative w-full">
            {/* Pipeline Container */}
            <div className="flex items-center gap-4 w-full">
              {stages.map((stageKey, index) => {
                const config = stageConfig[stageKey as keyof typeof stageConfig];
                const stageItems = groupedItems[stageKey] || [];
                const totalItems = stageItems.length;
                const IconComponent = config.icon;

                return (
                  <React.Fragment key={stageKey}>
                    {/* Stage Card */}
                    <div 
                      className="flex-1 stage-card"
                      style={{ animationDelay: `${index * 0.1}s` }}
                    >
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Card 
                            className={`
                              ${config.bgClass} ${config.glowClass}
                              backdrop-blur-sm border-2 transition-all duration-300 
                              cursor-pointer transform hover:scale-105 hover:-translate-y-1
                              min-h-[200px] relative overflow-hidden
                            `}
                            onClick={() => onStageClick(stageKey)}
                          >
                            {/* Gradient overlay */}
                            <div className={`absolute inset-0 bg-gradient-to-br ${config.gradient} opacity-5`} />
                            
                            <CardHeader className="pb-3 relative z-10">
                              <CardTitle className={`${config.textClass} flex items-center gap-3 text-lg`}>
                                <span className="text-2xl animate-pulse">{config.emoji}</span>
                                <IconComponent className="w-5 h-5" />
                                <span className="flex-1 text-base font-semibold">{config.title}</span>
                                <Badge 
                                  className={`
                                    ${config.textClass} bg-transparent border-current 
                                    text-lg px-3 py-1 font-bold shadow-lg
                                  `}
                                >
                                  {totalItems}
                                </Badge>
                              </CardTitle>
                              <p className="text-xs text-white/70 mt-1">{config.description}</p>
                            </CardHeader>
                            
                            <CardContent className="space-y-2 relative z-10">
                              {stageItems.length === 0 ? (
                                <div className="text-center py-6 text-white/40">
                                  <span className="text-3xl block mb-2">{config.emoji}</span>
                                  <p className="text-sm">No items</p>
                                </div>
                              ) : (
                                <div className="space-y-2">
                                  {stageItems.slice(0, 2).map((item) => (
                                    <Card 
                                      key={item.id} 
                                      className="bg-white/10 border-white/20 hover:bg-white/20 transition-all backdrop-blur-sm"
                                    >
                                      <CardContent className="p-3">
                                        <div className="space-y-1">
                                          <h4 className="text-white font-medium text-xs line-clamp-1">
                                            {item.title}
                                          </h4>
                                          <div className="flex items-center justify-between text-xs">
                                            {getStatusBadge(item.status, item.stage)}
                                            <div className="flex items-center gap-1 text-white/60">
                                              <Clock className="w-3 h-3" />
                                              <span>{item.time_in_stage}</span>
                                            </div>
                                          </div>
                                        </div>
                                      </CardContent>
                                    </Card>
                                  ))}
                                  
                                  {totalItems > 2 && (
                                    <div className="text-center py-1">
                                      <span className="text-xs text-white/60">
                                        +{totalItems - 2} more
                                      </span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-xs">
                          <div className="space-y-1">
                            <p className="font-semibold">{config.title}</p>
                            <p className="text-sm opacity-90">{config.description}</p>
                            <p className="text-xs opacity-75">Click to view detailed stage</p>
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </div>

                    {/* Animated Arrow (except after last card) */}
                    {index < stages.length - 1 && (
                      <div className="flex items-center justify-center px-2">
                        <div className="relative w-16 h-8 flex items-center justify-center">
                          {/* Background track */}
                          <div className="absolute w-12 h-1 bg-gradient-to-r from-white/20 to-white/40 rounded-full" />
                          
                          {/* Animated dot */}
                          <div className="absolute w-3 h-3 bg-gradient-to-r from-orange-400 to-purple-400 rounded-full shadow-lg flow-arrow-horizontal" />
                          
                          {/* Arrow head */}
                          <ChevronRight className="relative z-10 w-6 h-6 text-white/60 animate-pulse ml-8" />
                        </div>
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </div>

        {/* Mobile: Vertical Pipeline */}
        <div className="block md:hidden">
          <div className="space-y-4">
            {stages.map((stageKey, index) => {
              const config = stageConfig[stageKey as keyof typeof stageConfig];
              const stageItems = groupedItems[stageKey] || [];
              const totalItems = stageItems.length;
              const IconComponent = config.icon;

              return (
                <React.Fragment key={stageKey}>
                  {/* Stage Card */}
                  <div 
                    className="stage-card"
                    style={{ animationDelay: `${index * 0.15}s` }}
                  >
                    <Card 
                      className={`
                        ${config.bgClass} ${config.glowClass}
                        backdrop-blur-sm border-2 transition-all duration-300 
                        cursor-pointer transform hover:scale-102 relative overflow-hidden
                      `}
                      onClick={() => onStageClick(stageKey)}
                    >
                      {/* Gradient overlay */}
                      <div className={`absolute inset-0 bg-gradient-to-br ${config.gradient} opacity-5`} />
                      
                      <CardHeader className="pb-3 relative z-10">
                        <CardTitle className={`${config.textClass} flex items-center gap-3`}>
                          <span className="text-xl">{config.emoji}</span>
                          <IconComponent className="w-5 h-5" />
                          <span className="flex-1 text-base">{config.title}</span>
                          <Badge className={`${config.textClass} bg-transparent border-current px-2 py-1`}>
                            {totalItems}
                          </Badge>
                        </CardTitle>
                        <p className="text-xs text-white/70">{config.description}</p>
                      </CardHeader>
                      
                      <CardContent className="space-y-2 relative z-10">
                        {stageItems.length === 0 ? (
                          <div className="text-center py-4 text-white/40">
                            <span className="text-2xl block mb-1">{config.emoji}</span>
                            <p className="text-sm">No items</p>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {stageItems.slice(0, 2).map((item) => (
                              <Card 
                                key={item.id} 
                                className="bg-white/10 border-white/20 hover:bg-white/20 transition-all"
                              >
                                <CardContent className="p-3">
                                  <h4 className="text-white font-medium text-sm line-clamp-2 mb-1">
                                    {item.title}
                                  </h4>
                                  <div className="flex items-center justify-between text-xs">
                                    {getStatusBadge(item.status, item.stage)}
                                    <span className="text-white/60">{item.time_in_stage}</span>
                                  </div>
                                </CardContent>
                              </Card>
                            ))}
                            
                            {totalItems > 2 && (
                              <div className="text-center py-1">
                                <span className="text-xs text-white/60">
                                  +{totalItems - 2} more items
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>

                  {/* Vertical Arrow (except after last card) */}
                  {index < stages.length - 1 && (
                    <div className="flex justify-center py-2">
                      <div className="relative w-8 h-12 flex flex-col items-center justify-center">
                        {/* Background track */}
                        <div className="absolute w-1 h-8 bg-gradient-to-b from-white/20 to-white/40 rounded-full" />
                        
                        {/* Animated dot */}
                        <div className="absolute w-3 h-3 bg-gradient-to-b from-orange-400 to-purple-400 rounded-full shadow-lg flow-arrow-vertical" />
                        
                        {/* Arrow head */}
                        <ArrowDown className="relative z-10 w-5 h-5 text-white/60 animate-pulse mt-6" />
                      </div>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
};

export default LinearFlowPipeline;