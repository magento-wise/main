import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Brain, 
  Magnet, 
  FileText, 
  PenTool, 
  Palette, 
  CheckCircle,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useProgressTracking } from '@/hooks/useProgressTracking';

export interface ProcessingArticleData {
  id: string;
  title: string;
  previewId: string;
  customerId: string;
  startedAt: number;
}

interface LiveProcessingCardProps {
  article: ProcessingArticleData;
  onComplete: (articleId: string) => void;
  onError: (articleId: string, error: string) => void;
  onRetry: (articleId: string) => void;
}

const PROCESSING_STEPS = [
  { key: 'analyzing', message: '🧠 Analyzing transcript...', icon: Brain, progress: 15 },
  { key: 'extracting', message: '🧲 Extracting keywords...', icon: Magnet, progress: 30 },
  { key: 'outlining', message: '🗂 Outlining sections...', icon: FileText, progress: 45 },
  { key: 'writing', message: '✍️ Writing draft...', icon: PenTool, progress: 70 },
  { key: 'formatting', message: '🎨 Formatting content...', icon: Palette, progress: 85 },
  { key: 'finalizing', message: '✅ Finalizing article...', icon: CheckCircle, progress: 100 }
];

export const LiveProcessingCard: React.FC<LiveProcessingCardProps> = ({
  article,
  onComplete,
  onError,
  onRetry
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const { events, isLoading } = useProgressTracking(article.id, article.customerId);

  // Update elapsed time every second
  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedTime(Date.now() - article.startedAt);
    }, 1000);

    return () => clearInterval(interval);
  }, [article.startedAt]);

  // Progress simulation - advances every 3-5 seconds
  useEffect(() => {
    if (hasError) return;

    const timeout = setTimeout(() => {
      if (currentStepIndex < PROCESSING_STEPS.length - 1) {
        setCurrentStepIndex(prev => prev + 1);
      } else {
        // Processing complete
        onComplete(article.id);
      }
    }, Math.random() * 2000 + 3000); // 3-5 seconds

    return () => clearTimeout(timeout);
  }, [currentStepIndex, hasError, article.id, onComplete]);

  // Monitor for real errors from processing events
  useEffect(() => {
    const errorEvent = events.find(event => 
      event.event_type === 'error' || event.event_type === 'failed'
    );

    if (errorEvent && !hasError) {
      setHasError(true);
      setErrorMessage(errorEvent.event_data?.error || 'Processing failed');
      onError(article.id, errorEvent.event_data?.error || 'Processing failed');
    }
  }, [events, hasError, article.id, onError]);

  const currentStep = PROCESSING_STEPS[currentStepIndex];
  const IconComponent = currentStep.icon;

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const handleRetry = () => {
    setHasError(false);
    setErrorMessage('');
    setCurrentStepIndex(0);
    onRetry(article.id);
  };

  if (hasError) {
    return (
      <div className="bg-gradient-to-br from-red-900/20 to-red-800/10 rounded-xl border border-red-500/30 p-4 animate-fade-in">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-400" />
            <h4 className="font-medium text-white truncate flex-1">
              {article.title}
            </h4>
          </div>
          <Badge className="bg-red-500/20 text-red-300 border-red-400/30 text-xs">
            Failed
          </Badge>
        </div>
        
        <div className="text-sm text-red-300 mb-3">
          Processing failed: {errorMessage}
        </div>
        
        <div className="flex items-center justify-between">
          <div className="text-xs text-white/40">
            Failed after {formatTime(elapsedTime)}
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={handleRetry}
            className="border-red-400/30 text-red-300 hover:bg-red-500/10"
          >
            <RefreshCw className="w-3 h-3 mr-1" />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-[#101826] to-[#1D2A3A] rounded-xl border border-white/10 p-4 shadow-lg animate-fade-in">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2 flex-1">
          <IconComponent className="w-4 h-4 text-purple-400 animate-bounce" />
          <h4 className="font-medium text-white truncate flex-1">
            {article.title}
          </h4>
        </div>
        <Badge className="bg-purple-500/20 text-purple-300 border-purple-400/30 text-xs animate-pulse">
          Processing
        </Badge>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium text-white/80">
          <Sparkles className="w-4 h-4 text-purple-400" />
          <span>Generating your article...</span>
        </div>

        <div className="text-xs text-white/60 italic">
          {currentStep.message}
        </div>

        <Progress 
          value={currentStep.progress} 
          className="h-2 bg-white/10"
        />

        <div className="flex items-center justify-between text-xs text-white/40">
          <span>This card will update automatically</span>
          <span>⏱️ {formatTime(elapsedTime)}</span>
        </div>
      </div>

      {/* Progress indicator dots */}
      <div className="flex items-center justify-center gap-1 mt-3">
        {PROCESSING_STEPS.map((_, index) => (
          <div
            key={index}
            className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
              index <= currentStepIndex 
                ? 'bg-purple-400' 
                : 'bg-white/20'
            }`}
          />
        ))}
      </div>
    </div>
  );
};