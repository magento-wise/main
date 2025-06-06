
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Copy, Eye, RefreshCw } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface ContentPreviewPanelProps {
  formData: any;
}

const ContentPreviewPanel: React.FC<ContentPreviewPanelProps> = ({ formData }) => {
  const [isCopied, setIsCopied] = useState(false);
  const [isVisible, setIsVisible] = useState(true);

  const generateSamplePost = () => {
    const { 
      targetAudience, 
      contentGoals, 
      audiencePainPoints, 
      contentTone, 
      desiredEmotions,
      callToAction,
      contentTypes,
      videoSources,
      postingFrequency,
      audienceInterests
    } = formData;

    if (!targetAudience || !contentGoals.length) {
      return null;
    }

    const greeting = contentTone?.includes('Friendly') ? 'Hey' : 
                    contentTone?.includes('Professional') ? 'Hello' : 'Hi';
    
    const emoji = contentTone?.includes('Energetic') ? '🚀' : 
                 contentTone?.includes('Caring') ? '💙' : '👋';

    const painPoint = audiencePainPoints[0] || 'common challenges';
    const goal = contentGoals[0] || 'achieve success';
    const emotion = desiredEmotions[0] || 'motivated';
    const cta = callToAction || 'What\'s your biggest challenge? Let me know below! 👇';

    const toneIntro = contentTone?.includes('Professional') ? 'Here\'s what industry experts recommend:' : 
                     contentTone?.includes('Friendly') ? 'Let me share something that changed everything:' :
                     'Here\'s what I discovered that might help you:';

    const motivationalClose = desiredEmotions.includes('Motivated') ? '\n\nRemember: Every expert was once a beginner. You\'ve got this! 💪' : '';

    return `🎯 SAMPLE POST PREVIEW:

"${greeting} ${targetAudience}! ${emoji}

${audiencePainPoints.length > 0 ? `Tired of ${painPoint.toLowerCase()}? You're not alone.` : ''}

${toneIntro}

✅ Focus on one strategy at a time
✅ Track your progress consistently  
✅ Connect with others on the same journey

The key is staying ${emotion.toLowerCase()} even when progress feels slow.${motivationalClose}

${cta}

#${audienceInterests[0]?.replace(' ', '') || 'ContentStrategy'} #${targetAudience.split(' ')[0] || 'Business'}"

---

🤖 This is just one example. Our AI will generate unique, varied content based on:
• Latest trending videos from your selected sources${videoSources.length ? ` (${videoSources.slice(0,2).join(', ')})` : ''}
• Your specific audience insights  
• Platform best practices
• Engagement optimization techniques

📊 Expected Performance:
• ${postingFrequency || 'Regular'} posting schedule
• Optimized for ${videoSources.length ? videoSources.join(' & ') : 'selected platforms'}
• Focus on ${contentTypes.length ? contentTypes.join(', ') : 'your chosen content types'}`;
  };

  const setupInstructions = `🚀 GETTING STARTED

Complete the 3-step wizard to unlock:

✨ AI-powered content generation
📊 Performance analytics  
🎯 Audience targeting
📱 Multi-platform publishing
🔄 Automated scheduling

📋 Setup Progress:
${formData.targetAudience ? '✅' : '⏳'} Target audience defined
${formData.contentGoals.length ? '✅' : '⏳'} Goals & pain points set
${formData.contentTone ? '✅' : '⏳'} Tone & preferences configured

🎯 What happens next:
1. Our AI analyzes trending videos
2. Generates personalized content
3. Optimizes for your audience
4. Schedules across platforms
5. Tracks performance metrics

💡 Pro tip: The more specific your inputs, the better your content will perform!`;

  const samplePost = generateSamplePost();
  const content = samplePost || setupInstructions;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setIsCopied(true);
      toast({
        title: "Copied!",
        description: "Content preview copied to clipboard",
      });
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      toast({
        title: "Copy failed",
        description: "Unable to copy to clipboard",
        variant: "destructive"
      });
    }
  };

  return (
    <>
      {/* Mobile Toggle Button */}
      <div className="lg:hidden mb-4">
        <Button
          onClick={() => setIsVisible(!isVisible)}
          variant="outline"
          className="bg-gray-200 hover:bg-gray-300 text-gray-800 border-gray-300"
        >
          <Eye className="w-4 h-4 mr-2" />
          {isVisible ? 'Hide' : 'Show'} Preview
        </Button>
      </div>

      {/* Preview Panel */}
      <div className={`${isVisible ? 'block' : 'hidden lg:block'}`}>
        <Card className="bg-white/5 backdrop-blur-md border-white/10 sticky top-6">
          <CardHeader>
            <CardTitle className="text-white flex items-center justify-between">
              <span className="flex items-center">
                <Eye className="w-5 h-5 mr-2" />
                Content Preview
              </span>
              {samplePost && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-white hover:bg-white/10"
                  onClick={() => window.location.reload()}
                  aria-label="Regenerate preview"
                >
                  <RefreshCw className="w-4 h-4" />
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!samplePost ? (
              <div className="text-center p-6">
                <h3 className="text-lg font-semibold mb-4 text-white">Content Preview</h3>
                <p className="text-gray-300 mb-6">
                  Complete your content strategy to see a real-time sample post based on your audience, goals, and preferences.
                </p>
                <div className="space-y-2 text-left">
                  <div className="flex items-center gap-2 text-gray-300">
                    <span>🎯</span>
                    <span>Posts tailored to your exact audience</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-300">
                    <span>⚡️</span>
                    <span>Extracted from trending video content</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-300">
                    <span>🤖</span>
                    <span>Generated and scheduled automatically</span>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="bg-black/30 p-4 rounded-lg max-h-96 overflow-y-auto">
                  <pre className="text-sm text-gray-200 whitespace-pre-wrap font-mono">
                    {content}
                  </pre>
                </div>
                
                <Button
                  onClick={handleCopy}
                  variant="outline"
                  size="sm"
                  className="mt-4 w-full bg-gray-200 hover:bg-gray-300 text-gray-800 border-gray-300 focus:ring-2 focus:ring-blue-500"
                >
                  <Copy className="w-4 h-4 mr-2" />
                  {isCopied ? 'Copied!' : 'Copy Preview'}
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default ContentPreviewPanel;
