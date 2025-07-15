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
  // 4-Stage Pipeline Configuration with consistent theming
  const stageConfig = {
    awaiting_review: {
      title: 'Awaiting Review',
      icon: Eye,
      color: 'blue',
      bgClass: 'bg-blue-50/80 border-blue-200 hover:border-blue-300 hover:shadow-blue-200/50',
      textClass: 'text-blue-800',
      badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
      glowClass: 'hover:shadow-lg hover:shadow-blue-200/30',
      description: 'Article previews ready for approval',
      emoji: '👁️'
    },
    final_approval: {
      title: 'Awaiting Final Approval',
      icon: FileText,
      color: 'amber',
      bgClass: 'bg-amber-50/80 border-amber-200 hover:border-amber-300 hover:shadow-amber-200/50',
      textClass: 'text-amber-800',
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
      glowClass: 'hover:shadow-lg hover:shadow-amber-200/30',
      description: 'Generated articles ready for final review',
      emoji: '📖'
    },
    publishing_queue: {
      title: 'Publishing Queue',
      icon: Send,
      color: 'green',
      bgClass: 'bg-green-50/80 border-green-200 hover:border-green-300 hover:shadow-green-200/50',
      textClass: 'text-green-800',
      badgeClass: 'bg-green-100 text-green-800 border-green-200',
      glowClass: 'hover:shadow-lg hover:shadow-green-200/30',
      description: 'Approved articles ready for publishing',
      emoji: '🚀'
    },
    published: {
      title: 'Recently Published',
      icon: Check,
      color: 'purple',
      bgClass: 'bg-purple-50/80 border-purple-200 hover:border-purple-300 hover:shadow-purple-200/50',
      textClass: 'text-purple-800',
      badgeClass: 'bg-purple-100 text-purple-800 border-purple-200',
      glowClass: 'hover:shadow-lg hover:shadow-purple-200/30',
      description: 'Successfully published articles',
      emoji: '✅'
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
            {/* Pipeline Container - Full Width Flex Layout */}
            <div className="flex items-stretch justify-between w-full gap-6 min-h-[300px]">
              {stages.map((stageKey, index) => {
                const config = stageConfig[stageKey as keyof typeof stageConfig];
                const stageItems = groupedItems[stageKey] || [];
                const totalItems = stageItems.length;
                const IconComponent = config.icon;

                return (
                  <React.Fragment key={stageKey}>
                    {/* Stage Card - Equal Width and Height */}
                    <div 
                      className="flex-1 stage-card"
                      style={{ animationDelay: `${index * 0.1}s` }}
                    >
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Card 
                            className={`
                              ${config.bgClass} ${config.glowClass}
                              border-2 transition-all duration-300 
                              cursor-pointer transform hover:scale-102 
                              h-[300px] w-full relative shadow-lg flex flex-col
                            `}
                            onClick={() => onStageClick(stageKey)}
                          >
                            <CardHeader className="pb-3 flex-shrink-0">
                              <CardTitle className={`${config.textClass} flex items-center gap-2 text-sm`}>
                                <span className="text-lg">{config.emoji}</span>
                                <IconComponent className="w-4 h-4" />
                                <span className="flex-1 font-semibold leading-tight text-xs">{config.title}</span>
                                <Badge className={`${config.badgeClass} text-xs px-2 py-1 font-bold`}>
                                  {totalItems}
                                </Badge>
                              </CardTitle>
                              <p className="text-xs opacity-70 mt-1 line-clamp-2">{config.description}</p>
                            </CardHeader>
                            
                            <CardContent className="flex-1 overflow-hidden p-4 pt-0">
                              {stageItems.length === 0 ? (
                                <div className="text-center py-8 opacity-50">
                                  <span className="text-2xl block mb-2">{config.emoji}</span>
                                  <p className="text-sm">No items yet</p>
                                </div>
                              ) : (
                                <div className="space-y-2">
                                  {stageItems.slice(0, 3).map((item) => (
                                    <Card 
                                      key={item.id} 
                                      className="bg-white/80 border-gray-200 hover:bg-white transition-all"
                                    >
                                      <CardContent className="p-3">
                                        <div className="space-y-1">
                                          <h4 className="text-gray-800 font-medium text-xs line-clamp-1">
                                            {item.title}
                                          </h4>
                                          <div className="flex items-center justify-between text-xs">
                                            {getStatusBadge(item.status, item.stage)}
                                            <div className="flex items-center gap-1 text-gray-500">
                                              <Clock className="w-3 h-3" />
                                              <span>{item.time_in_stage}</span>
                                            </div>
                                          </div>
                                        </div>
                                      </CardContent>
                                    </Card>
                                  ))}
                                  
                                  {totalItems > 3 && (
                                    <div className="text-center py-1">
                                      <span className="text-xs opacity-60">
                                        +{totalItems - 3} more items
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
                      <div className="flex items-center justify-center">
                        <div className="relative w-16 h-8 flex items-center justify-center">
                          {/* Background track */}
                          <div className="absolute w-12 h-1 bg-gradient-to-r from-gray-300 to-gray-400 rounded-full" />
                          
                          {/* Animated dot */}
                          <div className="absolute w-3 h-3 bg-gradient-to-r from-orange-400 to-purple-400 rounded-full shadow-lg flow-arrow-horizontal" />
                          
                          {/* Arrow head */}
                          <ChevronRight className="relative z-10 w-6 h-6 text-gray-500 animate-pulse ml-8" />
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
                        border-2 transition-all duration-300 
                        cursor-pointer transform hover:scale-102 relative shadow-lg
                      `}
                      onClick={() => onStageClick(stageKey)}
                    >
                      <CardHeader className="pb-3">
                        <CardTitle className={`${config.textClass} flex items-center gap-3`}>
                          <span className="text-xl">{config.emoji}</span>
                          <IconComponent className="w-5 h-5" />
                          <span className="flex-1 text-base">{config.title}</span>
                          <Badge className={`${config.badgeClass} px-2 py-1`}>
                            {totalItems}
                          </Badge>
                        </CardTitle>
                        <p className="text-xs opacity-70">{config.description}</p>
                      </CardHeader>
                      
                      <CardContent className="space-y-2">
                        {stageItems.length === 0 ? (
                          <div className="text-center py-4 opacity-50">
                            <span className="text-2xl block mb-1">{config.emoji}</span>
                            <p className="text-sm">No items yet</p>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {stageItems.slice(0, 2).map((item) => (
                              <Card 
                                key={item.id} 
                                className="bg-white/80 border-gray-200 hover:bg-white transition-all"
                              >
                                <CardContent className="p-3">
                                  <h4 className="text-gray-800 font-medium text-sm line-clamp-2 mb-1">
                                    {item.title}
                                  </h4>
                                  <div className="flex items-center justify-between text-xs">
                                    {getStatusBadge(item.status, item.stage)}
                                    <span className="text-gray-500">{item.time_in_stage}</span>
                                  </div>
                                </CardContent>
                              </Card>
                            ))}
                            
                            {totalItems > 2 && (
                              <div className="text-center py-1">
                                <span className="text-xs opacity-60">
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
                        <div className="absolute w-1 h-8 bg-gradient-to-b from-gray-300 to-gray-400 rounded-full" />
                        
                        {/* Animated dot */}
                        <div className="absolute w-3 h-3 bg-gradient-to-b from-orange-400 to-purple-400 rounded-full shadow-lg flow-arrow-vertical" />
                        
                        {/* Arrow head */}
                        <ArrowDown className="relative z-10 w-5 h-5 text-gray-500 animate-pulse mt-6" />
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