import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Send } from 'lucide-react';
import { useArticlePublishing } from '@/hooks/useArticlePublishing';

export const PublishingTest = () => {
  const { publishArticle, isArticlePublishing } = useArticlePublishing();

  const handleTestPublish = async () => {
    console.log('🚀 Test publish button clicked');
    
    try {
      // Test with a mock article ID
      const result = await publishArticle('test-article-123');
      console.log('📊 Publish result:', result);
    } catch (error) {
      console.error('❌ Publish error:', error);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-8">
      <Card className="bg-zinc-900 border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Publishing Test</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-gray-300 text-sm">
              Click the button below to test the publishing functionality.
            </p>
            
            <Button
              onClick={handleTestPublish}
              disabled={isArticlePublishing('test-article-123')}
              className="w-full"
            >
              {isArticlePublishing('test-article-123') ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Publishing...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <Send className="w-4 h-4" />
                  <span>Test Publish</span>
                </div>
              )}
            </Button>
            
            <div className="text-xs text-gray-400">
              <p>Check the browser console for detailed logs.</p>
              <p>This will test the publishing service with a mock article ID.</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}; 