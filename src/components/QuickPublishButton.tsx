import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Rocket, Loader2 } from 'lucide-react';

interface QuickPublishButtonProps {
  articleId: string;
  articleTitle: string;
}

const QuickPublishButton: React.FC<QuickPublishButtonProps> = ({ 
  articleId, 
  articleTitle 
}) => {
  const [isPublishing, setIsPublishing] = useState(false);

  const handlePublish = async () => {
    setIsPublishing(true);
    
    try {
      console.log('🚀 Publishing article:', articleId, articleTitle);
      
      // Call WordPress publishing edge function
      const { data, error } = await supabase.functions.invoke('publish-to-wordpress', {
        body: { articleId }
      });

      console.log('📡 Publishing response:', { data, error });

      if (error) {
        console.error('❌ Publishing error:', error);
        throw error;
      }

      if (data?.success) {
        toast({
          title: "🎉 Published Successfully!",
          description: `"${articleTitle}" has been published to WordPress`,
        });
        
        // Refresh the page to see updated status
        setTimeout(() => {
          window.location.reload();
        }, 2000);
      } else {
        throw new Error(data?.error || 'Publishing failed');
      }
    } catch (error: any) {
      console.error('💥 Publishing error:', error);
      toast({
        title: "❌ Publishing Failed",
        description: error.message || 'An unexpected error occurred',
        variant: "destructive"
      });
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="p-6 bg-white/5 backdrop-blur-md border border-white/10 rounded-lg">
      <h3 className="text-white text-lg font-semibold mb-2">Ready to Publish</h3>
      <p className="text-gray-300 text-sm mb-4">
        Article: <span className="font-medium">{articleTitle}</span>
      </p>
      <p className="text-gray-400 text-xs mb-4">
        This article will be published to WordPress without a banner image.
      </p>
      
      <Button
        onClick={handlePublish}
        disabled={isPublishing}
        className="w-full bg-green-600 hover:bg-green-700 text-white"
      >
        {isPublishing ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Publishing...
          </>
        ) : (
          <>
            <Rocket className="w-4 h-4 mr-2" />
            🚀 Publish to WordPress Now
          </>
        )}
      </Button>
    </div>
  );
};

export default QuickPublishButton;