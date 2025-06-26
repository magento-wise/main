
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Zap } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface EnhanceArticleButtonProps {
  articleId: string;
  isEnhanced: boolean;
  onEnhanced: () => void;
}

export const EnhanceArticleButton = ({ articleId, isEnhanced, onEnhanced }: EnhanceArticleButtonProps) => {
  const [isEnhancing, setIsEnhancing] = useState(false);

  const handleEnhance = async () => {
    setIsEnhancing(true);
    try {
      // Get the article data
      const { data: article, error: articleError } = await supabase
        .from('articles')
        .select('*')
        .eq('id', articleId)
        .single();

      if (articleError || !article) {
        throw new Error('Article not found');
      }

      // Get customer data
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('*')
        .eq('id', article.customer_id)
        .single();

      if (customerError || !customer) {
        throw new Error('Customer not found');
      }

      // Call Claude enhancement
      const { data, error } = await supabase.functions.invoke('generate-articles', {
        body: {
          prompt: `You are enhancing an AI-generated article to premium quality. 

Customer Context:
- Company: ${customer.company || 'the company'}
- Strategy Settings: ${JSON.stringify(customer.strategy_settings || {})}
- Language: ${customer.strategy_settings?.language || 'English'}

Original Article:
Title: ${article.title}
Content: ${article.content}

Enhancement Task:
1. Improve flow, structure, and readability
2. Enrich with valuable insights and examples
3. Optimize language for engagement
4. Maintain original intent and key points
5. Add relevant information for comprehensiveness

IMPORTANT: Write entirely in ${customer.strategy_settings?.language || 'English'}.

Format response as:
ENHANCED_TITLE: [Improved title]
ENHANCED_CONTENT: [Complete enhanced content]`,
          maxTokens: 3000,
          temperature: 0.3,
          model: 'claude',
          language: customer.strategy_settings?.language || 'English',
          isEnhancement: true
        }
      });

      if (error) {
        throw new Error(error.message);
      }

      const response = data.content || '';
      const titleMatch = response.match(/ENHANCED_TITLE:\s*(.+?)(?=ENHANCED_CONTENT:|$)/s);
      const contentMatch = response.match(/ENHANCED_CONTENT:\s*(.+)$/s);

      const enhancedTitle = titleMatch ? titleMatch[1].trim() : article.title;
      const enhancedContent = contentMatch ? contentMatch[1].trim() : article.content;

      // Update the article
      const { error: updateError } = await supabase
        .from('articles')
        .update({
          title: enhancedTitle,
          content: enhancedContent,
          enhanced_by: 'Claude',
          enhanced_at: new Date().toISOString()
        })
        .eq('id', articleId);

      if (updateError) {
        throw new Error('Failed to update article');
      }

      toast({
        title: "Article Enhanced",
        description: "The article has been enhanced with Claude AI"
      });

      onEnhanced();
    } catch (error) {
      console.error('Enhancement error:', error);
      toast({
        title: "Enhancement Failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsEnhancing(false);
    }
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleEnhance}
      disabled={isEnhancing}
      className={`${isEnhanced 
        ? 'text-green-400 hover:text-green-300 hover:bg-green-500/10' 
        : 'text-purple-400 hover:text-purple-300 hover:bg-purple-500/10'
      }`}
      title={isEnhanced ? "Re-enhance with Claude" : "Enhance with Claude"}
    >
      <Zap className="w-4 h-4" />
      {isEnhancing && "..."}
    </Button>
  );
};
