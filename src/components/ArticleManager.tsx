
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import ArticleList from './articles/ArticleList';
import { ArticleFilters } from './articles/ArticleFilters';
import AutomaticBannerControls from './articles/AutomaticBannerControls';
import ArticleGenerationTrigger from './articles/ArticleGenerationTrigger';
import ArticleGenerationStatus from './articles/ArticleGenerationStatus';
import SchedulingPreferences from './articles/SchedulingPreferences';
import ArticlePreviewManager from './articles/ArticlePreviewManager';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Eye, CheckCircle, Zap, ArrowRight } from 'lucide-react';

interface ArticleManagerProps {
  customerId: string;
  publishingMode: string;
}

const ArticleManager = ({ customerId, publishingMode }: ArticleManagerProps) => {
  const { user } = useAuth();
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [searchValue, setSearchValue] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [channelFilter, setChannelFilter] = useState('all');
  const [dateRangeFilter, setDateRangeFilter] = useState('all');
  const [channels, setChannels] = useState<string[]>([]);
  const [totalArticles, setTotalArticles] = useState(0);
  const [filteredCount, setFilteredCount] = useState(0);
  const [activeStep, setActiveStep] = useState(1);

  const handleRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  // Load channels for filter dropdown
  useEffect(() => {
    const loadChannels = async () => {
      const { data, error } = await supabase
        .from('youtube_channels')
        .select('channel_name')
        .eq('customer_id', customerId);
      
      if (error) {
        console.error('Error loading channels:', error);
      } else {
        const channelNames = data.map(ch => ch.channel_name);
        setChannels(channelNames);
      }
    };
    
    if (customerId) {
      loadChannels();
    }
  }, [customerId]);

  const steps = [
    {
      number: 1,
      title: "Generate Preview",
      description: "Get article ideas based on your strategy",
      icon: Eye,
      buttonText: "Generate Articles Preview",
      variant: "outline" as const,
      component: <ArticlePreviewManager userId={user?.id || ''} />
    },
    {
      number: 2,
      title: "Review Suggestions",
      description: "Pick the best titles to move forward",
      icon: CheckCircle,
      buttonText: "Review & Configure",
      variant: "secondary" as const,
      component: (
        <div className="space-y-6">
          <SchedulingPreferences customerId={customerId} />
          <AutomaticBannerControls />
        </div>
      )
    },
    {
      number: 3,
      title: "Generate Full Article",
      description: "Create full-length content automatically",
      icon: Zap,
      buttonText: "Generate Full Articles",
      variant: "default" as const,
      component: (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ArticleGenerationTrigger 
              customerId={customerId} 
              onArticlesGenerated={handleRefresh}
            />
            <ArticleGenerationStatus 
              customerId={customerId} 
              refreshTrigger={refreshTrigger}
            />
          </div>

          <ArticleFilters 
            customerId={customerId}
            onSearchChange={setSearchValue}
            onStatusFilter={setStatusFilter}
            onChannelFilter={setChannelFilter}
            onDateRangeFilter={setDateRangeFilter}
            searchValue={searchValue}
            statusFilter={statusFilter}
            channelFilter={channelFilter}
            dateRangeFilter={dateRangeFilter}
            channels={channels}
            totalArticles={totalArticles}
            filteredCount={filteredCount}
          />

          <ArticleList 
            customerId={customerId} 
            publishingMode={publishingMode}
            searchValue={searchValue}
            statusFilter={statusFilter}
            channelFilter={channelFilter}
            dateRangeFilter={dateRangeFilter}
            refreshTrigger={refreshTrigger}
            onTotalCountChange={setTotalArticles}
            onFilteredCountChange={setFilteredCount}
          />
        </div>
      )
    }
  ];

  return (
    <div className="space-y-8">
      {/* Step Navigation Header */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Article Management Workflow</CardTitle>
          <CardDescription className="text-gray-300">
            Follow these steps to create and manage your content efficiently
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TooltipProvider>
            <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
              {steps.map((step, index) => {
                const Icon = step.icon;
                const isActive = activeStep === step.number;
                const isCompleted = activeStep > step.number;
                
                return (
                  <div key={step.number} className="flex-1">
                    <div className="flex flex-col items-center text-center space-y-4">
                      {/* Step Number and Icon */}
                      <div className={`
                        relative flex items-center justify-center w-16 h-16 rounded-full border-2 transition-all duration-300
                        ${isActive ? 'bg-blue-600 border-blue-600 text-white' : 
                          isCompleted ? 'bg-green-600 border-green-600 text-white' : 
                          'bg-white/10 border-white/20 text-gray-400'}
                      `}>
                        <Icon className="w-6 h-6" />
                        <span className="absolute -top-2 -right-2 w-6 h-6 bg-white text-black rounded-full text-xs font-bold flex items-center justify-center">
                          {step.number}
                        </span>
                      </div>

                      {/* Step Title and Description */}
                      <div className="space-y-2">
                        <h3 className={`font-semibold ${isActive ? 'text-white' : 'text-gray-300'}`}>
                          {step.title}
                        </h3>
                        <p className="text-sm text-gray-400 max-w-xs">
                          {step.description}
                        </p>
                      </div>

                      {/* Step Button */}
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant={step.variant}
                            size="sm"
                            onClick={() => setActiveStep(step.number)}
                            className={`
                              min-w-[140px] transition-all duration-300
                              ${isActive ? 'ring-2 ring-blue-400 ring-offset-2 ring-offset-transparent' : ''}
                              ${step.variant === 'default' ? 'bg-blue-600 hover:bg-blue-700 text-white' : ''}
                              ${step.variant === 'secondary' ? 'bg-purple-600 hover:bg-purple-700 text-white' : ''}
                              ${step.variant === 'outline' ? 'bg-white border-slate-300 text-slate-900 hover:bg-slate-100' : ''}
                            `}
                          >
                            {step.buttonText}
                            {!isActive && <ArrowRight className="w-4 h-4 ml-1" />}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{step.description}</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>

                    {/* Connector Arrow */}
                    {index < steps.length - 1 && (
                      <div className="hidden lg:block absolute top-8 left-full w-8 h-0.5 bg-white/20 transform translate-x-4" 
                           style={{ marginTop: '2rem' }} />
                    )}
                  </div>
                );
              })}
            </div>
          </TooltipProvider>
        </CardContent>
      </Card>

      <Separator className="bg-white/10" />

      {/* Active Step Content */}
      <div className="transition-all duration-300">
        {steps.find(step => step.number === activeStep)?.component}
      </div>
    </div>
  );
};

export default ArticleManager;
