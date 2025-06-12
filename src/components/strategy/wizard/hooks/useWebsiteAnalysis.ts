
import { useState } from 'react';
import { toast } from '@/hooks/use-toast';
import { AnalysisService } from '@/lib/analysisService';
import { GeneratedStrategy } from './types';

export const useWebsiteAnalysis = () => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [error, setError] = useState('');

  const analyzeWebsite = async (websiteUrl: string, customerId: string) => {
    if (!websiteUrl) {
      setError('Please enter a website URL');
      return null;
    }

    // Basic URL validation
    try {
      new URL(websiteUrl);
    } catch {
      setError('Please enter a valid URL');
      return null;
    }

    setError('');
    setIsAnalyzing(true);
    
    try {
      console.log('🔍 Starting website analysis for:', websiteUrl);
      
      // Call the AnalysisService to analyze the website
      const result = await AnalysisService.analyzeWebsite(websiteUrl, customerId);
      
      console.log('✅ Analysis result:', result);

      if (result.success && result.strategy) {
        const strategy = result.strategy;
        
        // Map the API response to our component state
        const mappedStrategy: GeneratedStrategy = {
          contentGoals: strategy.content_goals || ['Build authority', 'Generate leads'],
          targetAudience: strategy.target_audience || 'Business owners and professionals',
          toneStyle: strategy.tone_style || ['Professional', 'Helpful'],
          contentTopics: strategy.content_topics || ['Industry insights', 'Best practices'],
          callToActions: strategy.call_to_actions || ['Contact us', 'Learn more'],
          brandColors: {
            primary: strategy.brand_colors?.primary || '#2563eb',
            secondary: strategy.brand_colors?.secondary || '#f59e0b',
            accent: strategy.brand_colors?.accent
          },
          visualStyle: strategy.visual_style || 'Professional'
        };

        setAnalysisComplete(true);
        
        toast({
          title: "✨ Analysis Complete!",
          description: `We've analyzed ${result.websiteData?.title || 'your website'} and generated a personalized content strategy.`,
        });

        return mappedStrategy;
      } else {
        throw new Error('Invalid response from analysis service');
      }
    } catch (error) {
      console.error('❌ Website analysis failed:', error);
      setError('Failed to analyze website. Please check the URL and try again.');
      toast({
        title: "Analysis Failed",
        description: error.message || "There was an error analyzing your website. Please try again.",
        variant: "destructive"
      });
      return null;
    } finally {
      setIsAnalyzing(false);
    }
  };

  return {
    isAnalyzing,
    analysisComplete,
    error,
    analyzeWebsite,
    setError
  };
};
