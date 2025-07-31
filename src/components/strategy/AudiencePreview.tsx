import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { AudienceProfile } from '@/hooks/strategy/types';
import { 
  Lightbulb,
  Rocket,
  Code,
  Link,
  Flame,
  FileText,
  Palette
} from 'lucide-react';

interface AudiencePreviewProps {
  audienceProfile: AudienceProfile;
}

const AudiencePreview: React.FC<AudiencePreviewProps> = ({ audienceProfile }) => {
  const generateContentExample = () => {
    const { ageGroup, incomeLevel, techSavviness, professionalLevel, lifestyle } = audienceProfile;
    
    // Gen Z + Budget + Tech Expert example
    if (ageGroup === 'gen-z' && incomeLevel === 'budget' && techSavviness === 'expert') {
      return {
        title: "Hack Alert: Free AI Tools That'll 10x Your Startup",
        intro: "Yo entrepreneurs! Tired of bleeding cash on tools? Here's the tea - 5 game-changing AI tools that cost $0 but deliver unicorn-level results...",
        content: "Code examples included\nGitHub repos linked",
        cta: "Drop a flame if you want the full repo list!"
      };
    }
    
    // Baby Boomers + Premium + Business Owner example
    if (ageGroup === 'baby-boomers' && incomeLevel === 'premium') {
      return {
        title: "Established Excellence: AI Integration for Mature Enterprises",
        intro: "For business leaders with decades of experience, implementing artificial intelligence requires careful consideration of proven methodologies...",
        content: "ROI analysis included 📊\nImplementation timeline 📅",
        cta: "Schedule a consultation to discuss your specific integration requirements"
      };
    }
    
    // Millennial + Professional + Balanced example
    if (ageGroup === 'millennials' && professionalLevel === 'mid-management' && lifestyle === 'balanced') {
      return {
        title: "5-Minute Marketing Wins for Busy Professionals",
        intro: "As a working professional, you need marketing strategies that actually fit into your real schedule. Here are proven tactics that take minutes, not hours...",
        content: "Quick implementation guides 📋\nTime-saving templates 📝",
        cta: "Download the busy professional's marketing toolkit"
      };
    }
    
    // Executive + Fast-paced example
    if (professionalLevel === 'executive' && lifestyle === 'fast-paced') {
      return {
        title: "Marketing Automation ROI: Executive Summary",
        intro: "Executive brief: Key performance indicators show 300% ROI improvement with strategic automation implementation...",
        content: "Strategic framework overview 📈\nImplementation roadmap 🗺️",
        cta: "Schedule your strategic consultation"
      };
    }
    
    // Default example
    return {
      title: "Transform Your Business with Smart Automation",
      intro: "Discover how the right automation strategy can revolutionize your business operations and drive sustainable growth...",
      content: "Best practices included 📚\nCase studies provided 📊",
      cta: "Learn more about our solutions"
    };
  };

  const getVariationExample = () => {
    const { ageGroup, professionalLevel, techSavviness } = audienceProfile;
    
    if (ageGroup === 'gen-z' && techSavviness === 'expert') {
      return "Hack Alert: Code That'll Break the Internet";
    }
    
    if (ageGroup === 'millennials' && audienceProfile.lifestyle === 'balanced') {
      return "5-Minute Marketing Wins for Busy Parents";
    }
    
    if (ageGroup === 'baby-boomers') {
      return "Time-Tested Strategies for Sustainable Growth";
    }
    
    if (professionalLevel === 'executive') {
      return "Executive Brief: Strategic Implementation Framework";
    }
    
    return "Smart Solutions for Modern Business";
  };

  const getCTAVariation = () => {
    const { incomeLevel, professionalLevel, techSavviness, lifestyle } = audienceProfile;
    
    if (incomeLevel === 'budget') {
      return "Get the free starter toolkit 👉";
    }
    
    if (professionalLevel === 'executive') {
      return "Schedule your strategic consultation";
    }
    
    if (techSavviness === 'expert') {
      return "Access the GitHub repository";
    }
    
    if (lifestyle === 'balanced') {
      return "Download the practical guide";
    }
    
    return "Learn more about our solution";
  };

  const example = generateContentExample();

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          👁️ See How Your Content Adapts
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <h4 className="text-white font-medium mb-3">
            <FileText className="h-4 w-4 inline mr-1" />
            Sample Article Preview
          </h4>
          <p className="text-blue-300 text-sm mb-3">
            Current Selection: {audienceProfile.ageGroup.replace('-', ' ')} + {audienceProfile.incomeLevel} + {audienceProfile.techSavviness}
          </p>
          <div className="bg-black/20 p-4 rounded-lg text-white font-mono text-sm">
            <h3 className="text-lg font-bold mb-3"># {example.title}</h3>
            <div className="whitespace-pre-line mb-4 text-gray-200">{example.intro}</div>
            <div className="whitespace-pre-line mb-4 text-gray-300">{example.content}</div>
            <Separator className="my-4 bg-white/20" />
            <div className="whitespace-pre-line text-blue-300">{example.cta}</div>
          </div>
        </div>

        <div>
          <h4 className="text-white font-medium mb-3">
            <Palette className="h-4 w-4 inline mr-1" />
            Content Variations by Audience
          </h4>
          <div className="space-y-3">
            <div className="bg-gray-800/50 p-3 rounded-lg">
              <p className="text-blue-300 text-sm">Headline Variation:</p>
              <p className="text-white font-medium">{getVariationExample()}</p>
            </div>
            <div className="bg-gray-800/50 p-3 rounded-lg">
              <p className="text-green-300 text-sm">CTA Variation:</p>
              <p className="text-white font-medium">{getCTAVariation()}</p>
            </div>
          </div>
        </div>

        <div>
          <h4 className="text-white font-medium mb-3">📊 Targeting Impact</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-green-500/10 p-3 rounded-lg border border-green-500/20">
              <p className="text-green-400 text-sm font-medium">300% more specific</p>
              <p className="text-gray-300 text-xs">than geographic targeting</p>
            </div>
            <div className="bg-blue-500/10 p-3 rounded-lg border border-blue-500/20">
              <p className="text-blue-400 text-sm font-medium">Hyper-personalized</p>
              <p className="text-gray-300 text-xs">content that resonates</p>
            </div>
            <div className="bg-purple-500/10 p-3 rounded-lg border border-purple-500/20">
              <p className="text-purple-400 text-sm font-medium">Higher engagement</p>
              <p className="text-gray-300 text-xs">through demographic alignment</p>
            </div>
            <div className="bg-yellow-500/10 p-3 rounded-lg border border-yellow-500/20">
              <p className="text-yellow-400 text-sm font-medium">Better conversions</p>
              <p className="text-gray-300 text-xs">with precise targeting</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AudiencePreview;
