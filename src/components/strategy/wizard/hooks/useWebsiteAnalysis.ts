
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
        
        // Show different messages based on analysis type
        const isBasicAnalysis = result.websiteData?.isBasicAnalysis || strategy.analysis_metadata?.is_basic_analysis;
        
        if (isBasicAnalysis) {
          toast({
            title: "✨ Analysis Complete!",
            description: `We've created a strategy and SEO keywords based on your domain. The website content couldn't be fully accessed, but we've generated a solid foundation you can customize.`,
          });
        } else {
          toast({
            title: "✨ Analysis Complete!",
            description: `We've analyzed ${result.websiteData?.title || 'your website'} and generated a personalized content strategy with SEO keywords.`,
          });
        }

        // Show additional notification about SEO keywords if they were generated
        if (strategy.seo_keywords && strategy.seo_keywords.length > 0) {
          setTimeout(() => {
            toast({
              title: "🎯 SEO Keywords Generated",
              description: `${strategy.seo_keywords.length} SEO keywords have been automatically added to your strategy. Check the SEO Settings tab to review and customize them.`,
            });
          }, 2000);
        }

        return mappedStrategy;
      } else {
        throw new Error('Invalid response from analysis service');
      }
    } catch (error) {
      console.error('❌ Website analysis failed:', error);
      
      // Provide more specific error messages
      let errorMessage = 'Failed to analyze website. Please check the URL and try again.';
      
      if (error.message.includes('403') || error.message.includes('Forbidden')) {
        errorMessage = 'The website is blocking our analysis tool. Please try a different URL or contact support.';
      } else if (error.message.includes('timeout') || error.message.includes('network')) {
        errorMessage = 'Network timeout. Please check your connection and try again.';
      } else if (error.message.includes('non-2xx status code')) {
        errorMessage = 'Unable to access the website. Please verify the URL is correct and publicly accessible.';
      }
      
      setError(errorMessage);
      toast({
        title: "Analysis Failed",
        description: errorMessage,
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
