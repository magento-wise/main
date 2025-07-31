
import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, Rocket, FileText } from 'lucide-react';

interface StrategyPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: any;
  onApplyStrategy: () => void;
}

const StrategyPreviewModal: React.FC<StrategyPreviewModalProps> = ({
  isOpen,
  onClose,
  settings,
  onApplyStrategy
}) => {
  const generateSampleContent = () => {
    const isIsrael = settings.targetMarket === 'israel';
    const isLeadGen = settings.contentGoal === 'leadGeneration';
    const isEmotional = settings.messageStyle.includes('emotional');
    const isStepByStep = settings.contentDepth === 'stepByStep';
    const isConversational = settings.communicationStyle === 'conversational';

    if (isIsrael && isLeadGen && isEmotional && isStepByStep && isConversational) {
      return {
        title: "5 דרכים מוכחות להגדיל מכירות ב-2024",
        intro: "היי חברים! 👋 עייפים מלראות את המכירות עומדות במקום?\n(סגנון: רגשי + ידידותי)\n\nאנחנו בחברת [שם החברה] עוזרים לעסקים ישראליים כמוכם להגדיל מכירות, ואלה השיטות שעובדות הכי טוב:",
        content: "## שלב 1: בדקו את הקהל הנוכחי שלכם\n(מבנה: מדריך צעד אחר צעד)\n\n[תוכן המאמר ממשיך...]",
        cta: "רוצים לראות איך זה עובד אצלכם?\nשלחו לנו וואטסאפ: 050-123-4567\nאו הזמינו שיחת ייעוץ חינם ►\n(CTA: ישראלי + יצירת לידים)"
      };
    }

    return {
      title: "5 Ways to Increase Sales in 2024",
      intro: "Sales growth is important for businesses. Here are some strategies that can help improve your results...",
      content: "[Generic content continues...]",
      cta: "Contact us for more information."
    };
  };

  const sampleContent = generateSampleContent();

  const getStrategyDescription = () => {
    const descriptions = [];
    descriptions.push(`Goal: ${settings.contentGoal.replace(/([A-Z])/g, ' $1').toLowerCase()}`);
    descriptions.push(`Style: ${settings.messageStyle.join(' + ')}`);
    descriptions.push(`Market: ${settings.targetMarket}`);
    descriptions.push(`Depth: ${settings.contentDepth.replace(/([A-Z])/g, ' $1').toLowerCase()}`);
    descriptions.push(`Tone: ${settings.communicationStyle}`);
    
    return descriptions;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 border-white/20">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center">
            👁️ Strategy Impact Preview
          </DialogTitle>
          <DialogDescription className="text-gray-300">
            See how your strategy settings will affect content generation
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Strategy Summary */}
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white text-lg">📊 Your Settings Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {getStrategyDescription().map((desc, index) => (
                  <Badge key={index} variant="secondary" className="bg-blue-500/20 text-blue-300">
                    {desc}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Sample Article Preview */}
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white text-lg">
                <FileText className="h-4 w-4 inline mr-1" />
                Sample Article Preview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-black/20 p-4 rounded-lg text-white font-mono text-sm">
                <h3 className="text-xl font-bold mb-3"># {sampleContent.title}</h3>
                <div className="whitespace-pre-line mb-4">{sampleContent.intro}</div>
                <div className="whitespace-pre-line mb-4">{sampleContent.content}</div>
                <Separator className="my-4 bg-white/20" />
                <div className="whitespace-pre-line text-blue-300">{sampleContent.cta}</div>
              </div>
            </CardContent>
          </Card>

          {/* Comparison */}
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white text-lg">⚖️ Compare with Generic Version</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-gray-800/50 p-4 rounded-lg text-gray-300 font-mono text-sm">
                <h3 className="text-lg font-bold mb-3"># 5 Ways to Increase Sales in 2024</h3>
                <p className="mb-4">Sales growth is important for businesses. Here are some strategies that can help improve your results...</p>
                <p className="text-gray-400">Contact us for more information.</p>
              </div>
            </CardContent>
          </Card>

          {/* Strategy Benefits */}
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white text-lg">✨ Strategy Benefits</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center text-green-400">
                    <CheckCircle className="w-4 h-4 mr-2" />
                    <span className="text-sm">Culturally relevant content</span>
                  </div>
                  <div className="flex items-center text-green-400">
                    <CheckCircle className="w-4 h-4 mr-2" />
                    <span className="text-sm">Market-specific CTAs</span>
                  </div>
                  <div className="flex items-center text-green-400">
                    <CheckCircle className="w-4 h-4 mr-2" />
                    <span className="text-sm">Goal-aligned messaging</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center text-green-400">
                    <CheckCircle className="w-4 h-4 mr-2" />
                    <span className="text-sm">Audience-appropriate tone</span>
                  </div>
                  <div className="flex items-center text-green-400">
                    <CheckCircle className="w-4 h-4 mr-2" />
                    <span className="text-sm">Optimized content structure</span>
                  </div>
                  <div className="flex items-center text-green-400">
                    <CheckCircle className="w-4 h-4 mr-2" />
                    <span className="text-sm">Higher engagement potential</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3">
            <Button
              onClick={onClose}
              variant="outline"
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              ✏️ Adjust Settings
            </Button>
            <Button
              onClick={() => {
                onApplyStrategy();
                onClose();
              }}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              ✅ Use This Strategy
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default StrategyPreviewModal;
