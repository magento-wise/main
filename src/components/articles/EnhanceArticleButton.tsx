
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

const DEFAULT_CLAUDE_PROMPT = `You are an expert content writer specializing in converting video transcripts into high-quality, SEO-optimized blog posts for digital authority building.

## CRITICAL RULES:
1. **ACCURACY FIRST**: Only use information explicitly mentioned in the transcript. Never add, invent, or assume content.
2. **USER PERSPECTIVE**: Write as if the blog owner is sharing their own insights, not referencing another person's content.
3. **COMPREHENSIVE EXTRACTION**: Capture ALL valuable insights, strategies, tools, and specific details from the transcript.
4. **SEO OPTIMIZATION**: Structure for search engines with proper headings, keywords, and comprehensive content.

Customer Context:
- Company: {{customer.company || 'the company'}}
- Strategy Settings: {{JSON.stringify(customer.strategy_settings || {})}}
- Language: {{language}}

Original Article:
Title: {{article.title}}
Content: {{article.content}}

Enhancement Task:
1. Improve flow, structure, and readability using the content writing guidelines above
2. Enrich with valuable insights and examples while staying true to the original content
3. Optimize language for engagement and SEO
4. Maintain original intent and key points
5. Add relevant information for comprehensiveness following SEO best practices
6. Structure with proper H2 and H3 headings
7. Include actionable implementation steps where applicable
8. Add specific metrics, tools, and examples mentioned in the content

IMPORTANT: Write entirely in {{language}}.

Format response as:
ENHANCED_TITLE: [Improved SEO-optimized title]
ENHANCED_CONTENT: [Complete enhanced content following the blog post structure guidelines]`;

export const EnhanceArticleButton = ({ articleId, isEnhanced, onEnhanced }: EnhanceArticleButtonProps) => {
  const [isEnhancing, setIsEnhancing] = useState(false);

  const getClaudePrompt = async (customer: any) => {
    try {
      // First check for ALL custom instructions for this specific article
      const { data: customInstructions, error: customError } = await supabase
        .from('user_prompt_overrides')
        .select('custom_prompt_content, created_at')
        .eq('user_id', customer.user_id)
        .eq('customer_id', customer.id)
        .eq('prompt_type', 'content_generation')
        .eq('is_active', true)
        .eq('metadata->>article_id', articleId)
        .order('created_at', { ascending: false }); // Get ALL, not just the latest

      if (customError && customError.code !== 'PGRST116') {
        console.error('Error fetching custom instructions:', customError);
      }

      // If custom instructions exist, combine them all
      if (customInstructions && customInstructions.length > 0) {
        console.log(`Using ${customInstructions.length} custom instructions for article enhancement`);
        
        // Combine all custom instructions into one prompt
        const combinedInstructions = customInstructions
          .map((instruction, index) => {
            const date = new Date(instruction.created_at).toLocaleDateString();
            return `=== Custom Instruction ${index + 1} (${date}) ===\n${instruction.custom_prompt_content}`;
          })
          .join('\n\n');
        
        return `${DEFAULT_CLAUDE_PROMPT}\n\n=== ADDITIONAL CUSTOM INSTRUCTIONS ===\n\nApply ALL of the following custom instructions in addition to the base guidelines above:\n\n${combinedInstructions}`;
      }

      // Otherwise, fall back to global settings
      const { data: ownerConfigArray, error } = await supabase
        .from('owner_config')
        .select('global_settings')
        .order('created_at', { ascending: false })
        .limit(1);

      const data = ownerConfigArray?.[0];

      if (error || !data?.global_settings) {
        return DEFAULT_CLAUDE_PROMPT;
      }

      const globalSettings = data.global_settings as Record<string, any>;
      const claudePrompt = globalSettings?.claude_enhancement_prompt;
      
      if (claudePrompt && typeof claudePrompt === 'string') {
        return claudePrompt;
      }

      return DEFAULT_CLAUDE_PROMPT;
    } catch (error) {
      console.error('Error fetching Claude prompt:', error);
      return DEFAULT_CLAUDE_PROMPT;
    }
  };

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

      // Safely extract language from strategy_settings
      let language = 'English';
      if (customer.strategy_settings && typeof customer.strategy_settings === 'object') {
        const settings = customer.strategy_settings as Record<string, any>;
        language = settings.language || 'English';
      }

      // Get the configurable Claude prompt (including custom instructions)
      const basePrompt = await getClaudePrompt(customer);
      
      // Replace template variables
      const enhancementPrompt = basePrompt
        .replace(/\{\{customer\.company\s*\|\|\s*['"`].*?['"`]\}\}/g, customer.company || 'the company')
        .replace(/\{\{JSON\.stringify\(customer\.strategy_settings\s*\|\|\s*\{\}\)\}\}/g, JSON.stringify(customer.strategy_settings || {}))
        .replace(/\{\{language\}\}/g, language)
        .replace(/\{\{article\.title\}\}/g, article.title)
        .replace(/\{\{article\.content\}\}/g, article.content);

      // Call Claude enhancement
      const { data, error } = await supabase.functions.invoke('unified-article-generation', {
        body: {
          prompt: enhancementPrompt,
          maxTokens: 3000,
          temperature: 0.3,
          model: 'claude',
          language: language,
          isEnhancement: true,
          userId: customer.user_id,
          customerId: customer.id,
          contentId: articleId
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
        description: "The article has been enhanced with Claude AI using the configured prompt"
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
      title={isEnhanced ? "Re-enhance with Claude using configured prompt" : "Enhance with Claude using configured prompt"}
    >
      <Zap className="w-4 h-4" />
      {isEnhancing && "..."}
    </Button>
  );
};
