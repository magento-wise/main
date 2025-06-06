
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Eye, RefreshCw } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { generateLivePreview } from './utils/previewGenerator';
import DefaultPreviewContent from './preview/DefaultPreviewContent';
import LivePreviewContent from './preview/LivePreviewContent';
import MobilePreviewToggle from './preview/MobilePreviewToggle';

interface ContentPreviewPanelProps {
  formData: any;
}

const ContentPreviewPanel: React.FC<ContentPreviewPanelProps> = ({ formData }) => {
  const [isVisible, setIsVisible] = useState(true);
  const [previewContent, setPreviewContent] = useState<{ type: string; content: string }>({
    type: 'default',
    content: ''
  });

  // Generate the live preview based on form data
  useEffect(() => {
    const generatedPreview = generateLivePreview(formData);
    setPreviewContent(generatedPreview);
  }, [formData]);

  const handleRegenerate = () => {
    // Force re-render by setting state
    setPreviewContent(prevState => ({
      ...prevState,
      content: prevState.content + ' '
    }));
    
    // Then set back to normal
    setTimeout(() => {
      const generatedPreview = generateLivePreview(formData);
      setPreviewContent(generatedPreview);
      toast({
        title: "Preview regenerated",
        description: "Content preview has been refreshed",
      });
    }, 10);
  };

  const toggleVisibility = () => {
    setIsVisible(!isVisible);
  };

  return (
    <>
      {/* Mobile Toggle Button */}
      <MobilePreviewToggle isVisible={isVisible} onToggle={toggleVisibility} />

      {/* Preview Panel */}
      <div className={`${isVisible ? 'block' : 'hidden lg:block'}`}>
        <Card className="bg-white/5 backdrop-blur-md border-white/10 sticky top-6">
          <CardHeader>
            <CardTitle className="text-white flex items-center justify-between">
              <span className="flex items-center">
                <Eye className="w-5 h-5 mr-2" />
                Content Preview
              </span>
              {previewContent.type === 'live' && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-white hover:bg-white/10"
                  onClick={handleRegenerate}
                  aria-label="Regenerate preview"
                >
                  <RefreshCw className="w-4 h-4" />
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {previewContent.type === 'default' ? (
              <DefaultPreviewContent formData={formData} />
            ) : (
              <LivePreviewContent 
                content={previewContent.content} 
                onRegenerate={handleRegenerate} 
              />
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default ContentPreviewPanel;
