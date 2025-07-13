import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { DirectApiGeneration } from '@/services/directApiGeneration';

export const useDirectApiGeneration = () => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatingArticleId, setGeneratingArticleId] = useState<string | null>(null);
  const { toast } = useToast();

  const generateArticle = async (
    articleId: string, 
    previewId: string | undefined, 
    userId: string,
    onSuccess?: () => void
  ) => {
    if (isGenerating) {
      toast({
        title: "Generation In Progress",
        description: "Please wait for the current generation to complete.",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);
    setGeneratingArticleId(articleId);

    try {
      console.log('Starting direct API generation for article:', articleId);
      
      if (!userId) {
        throw new Error('User not authenticated');
      }
      
      // Show initial loading toast
      toast({
        title: "Generation Started",
        description: "Generating article using your stored API keys...",
      });
      
      // Generate and save article directly
      await DirectApiGeneration.generateAndSaveArticle(articleId, previewId, userId);
      
      // Success
      toast({
        title: "Generation Complete ✅",
        description: "Article has been generated successfully using direct API integration.",
      });
      
      // Call success callback if provided
      if (onSuccess) {
        onSuccess();
      }
      
    } catch (error: any) {
      console.error('Error in direct API generation:', error);
      
      let errorMessage = "Failed to generate article. Please try again.";
      
      // Provide specific error messages based on error type
      if (error.message.includes('No API keys found')) {
        errorMessage = "No API keys found. Please add OpenAI or Anthropic API keys in Settings > AI Tools.";
      } else if (error.message.includes('Article not found')) {
        errorMessage = "Article not found. Please refresh the page and try again.";
      } else if (error.message.includes('All AI providers failed')) {
        errorMessage = "All AI providers failed. Please check your API keys and try again.";
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast({
        title: "Generation Failed ❌",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
      setGeneratingArticleId(null);
    }
  };

  return {
    generateArticle,
    isGenerating,
    generatingArticleId
  };
};