
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Copy, Eye } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface ContentPreviewPanelProps {
  formData: any;
}

const ContentPreviewPanel: React.FC<ContentPreviewPanelProps> = ({ formData }) => {
  const [isCopied, setIsCopied] = useState(false);

  const generateSamplePost = () => {
    const { 
      targetAudience, 
      contentGoals, 
      audiencePainPoints, 
      contentTone, 
      desiredEmotions,
      callToAction,
      contentTypes,
      videoSources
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
    const cta = callToAction || 'Learn more';

    return `🎯 SAMPLE POST PREVIEW:

"${greeting} ${targetAudience}! ${emoji}

Struggling with ${painPoint.toLowerCase()}?

${contentTone?.includes('Professional') ? 'Research shows that' : 'Here\'s what I\'ve learned:'} ${goal.toLowerCase()} becomes much easier when you:

✅ Focus on one strategy at a time
✅ Track your progress consistently  
✅ Connect with others on the same journey

The key is staying ${emotion.toLowerCase()} even when progress feels slow.

${cta}

#${contentTypes[0]?.replace(' ', '') || 'ContentStrategy'} #${targetAudience.split(' ')[0] || 'Business'}"

---

🤖 This is just one example. Our AI will generate unique, varied content based on:
• Latest trending videos from your selected sources${videoSources.length ? ` (${videoSources.slice(0,2).join(', ')})` : ''}
• Your specific audience insights  
• Platform best practices
• Engagement optimization techniques

📊 Expected Performance:
• ${formData.postingFrequency || 'Regular'} posting schedule
• Optimized for ${videoSources.length ? videoSources.join(', ') : 'selected platforms'}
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
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Eye className="w-5 h-5 mr-2" />
          Content Preview
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="bg-black/30 p-4 rounded-lg max-h-96 overflow-y-auto">
          <pre className="text-sm text-gray-200 whitespace-pre-wrap font-mono">
            {content}
          </pre>
        </div>
        
        <Button
          onClick={handleCopy}
          variant="outline"
          size="sm"
          className="mt-4 w-full border-white/20 text-white hover:bg-white/10"
        >
          <Copy className="w-4 h-4 mr-2" />
          {isCopied ? 'Copied!' : 'Copy Preview'}
        </Button>
      </CardContent>
    </Card>
  );
};

export default ContentPreviewPanel;
