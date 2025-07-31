
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ChevronDown, ChevronUp, HelpCircle, X, Plus, Lightbulb } from 'lucide-react';
import { Customer } from '@/types/customer';

interface ContentAdvancedSettingsProps {
  customer: Customer;
  onUpdate: (challenges: string[], aspirations: string) => void;
}

const CHALLENGE_OPTIONS = [
  "Lack of time",
  "Too expensive solutions", 
  "Information overwhelm",
  "Poor past results",
  "Don't trust experts",
  "Complex solutions",
  "No clear guidance",
  "Technical difficulties",
  "Budget constraints",
  "Analysis paralysis"
];

const ContentAdvancedSettings: React.FC<ContentAdvancedSettingsProps> = ({
  customer,
  onUpdate
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedChallenges, setSelectedChallenges] = useState<string[]>(
    customer.audience_challenges || []
  );
  const [aspirations, setAspirations] = useState(
    customer.audience_aspirations || ''
  );
  const [customChallenge, setCustomChallenge] = useState('');

  const handleChallengeToggle = (challenge: string) => {
    const updated = selectedChallenges.includes(challenge)
      ? selectedChallenges.filter(c => c !== challenge)
      : [...selectedChallenges, challenge];
    
    setSelectedChallenges(updated);
    onUpdate(updated, aspirations);
  };

  const handleAddCustomChallenge = () => {
    if (customChallenge.trim() && !selectedChallenges.includes(customChallenge.trim())) {
      const updated = [...selectedChallenges, customChallenge.trim()];
      setSelectedChallenges(updated);
      setCustomChallenge('');
      onUpdate(updated, aspirations);
    }
  };

  const handleRemoveChallenge = (challenge: string) => {
    const updated = selectedChallenges.filter(c => c !== challenge);
    setSelectedChallenges(updated);
    onUpdate(updated, aspirations);
  };

  const handleAspirationsChange = (value: string) => {
    setAspirations(value);
    onUpdate(selectedChallenges, value);
  };

  const getSuggestedChallenges = () => {
    const analysisData = customer.website_analysis_data as any;
    if (!analysisData) return [];
    
    // Smart suggestions based on website content
    const suggestions = [];
    const content = (analysisData.paragraphs || []).join(' ').toLowerCase();
    
    if (content.includes('time') || content.includes('busy') || content.includes('quick')) {
      suggestions.push("Lack of time");
    }
    if (content.includes('afford') || content.includes('budget') || content.includes('cost')) {
      suggestions.push("Budget constraints");
    }
    if (content.includes('complex') || content.includes('difficult') || content.includes('confusing')) {
      suggestions.push("Complex solutions");
    }
    if (content.includes('overwhelm') || content.includes('too much') || content.includes('information')) {
      suggestions.push("Information overwhelm");
    }
    
    return suggestions.filter(s => !selectedChallenges.includes(s));
  };

  const getSuggestedAspirations = () => {
    const analysisData = customer.website_analysis_data as any;
    if (!analysisData || aspirations.trim()) return '';
    
    const content = (analysisData.paragraphs || []).join(' ').toLowerCase();
    const ctaButtons = (analysisData.ctaButtons || []).join(' ').toLowerCase();
    
    if (content.includes('grow') && content.includes('business')) {
      return "Achieve sustainable business growth and financial freedom";
    }
    if (content.includes('automation') || ctaButtons.includes('automate')) {
      return "Build automated systems that generate consistent results";
    }
    if (content.includes('expert') || content.includes('authority')) {
      return "Become a recognized authority in their industry";
    }
    if (content.includes('lead') || content.includes('customer')) {
      return "Generate a steady stream of qualified leads and customers";
    }
    
    return "Achieve their professional goals with confidence and clarity";
  };

  const beforeAfterExample = {
    without: "Here are 5 marketing tips for your business...",
    with: "Struggling with lack of time to implement marketing strategies? Here are 5 quick wins that busy entrepreneurs can execute in under 30 minutes each, helping you finally achieve that dream of automated lead generation..."
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader className="cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <CardTitle className="text-white">Content Advanced Settings</CardTitle>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="sm" className="p-1 h-auto">
                    <HelpCircle className="w-4 h-4 text-gray-400" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="max-w-md p-4">
                  <div className="space-y-3">
                    <p className="font-medium">See the difference advanced targeting makes:</p>
                    <div className="space-y-2">
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wide">Without Advanced Settings:</p>
                        <p className="text-sm italic text-gray-300">"{beforeAfterExample.without}"</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wide">With Advanced Settings:</p>
                        <p className="text-sm italic text-green-300">"{beforeAfterExample.with}"</p>
                      </div>
                    </div>
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <div className="flex items-center space-x-2">
            {(selectedChallenges.length > 0 || aspirations.trim()) && (
              <Badge variant="secondary" className="bg-purple-600/20 text-purple-300">
                {selectedChallenges.length + (aspirations.trim() ? 1 : 0)} configured
              </Badge>
            )}
            {isExpanded ? (
              <ChevronUp className="w-5 h-5 text-gray-400" />
            ) : (
              <ChevronDown className="w-5 h-5 text-gray-400" />
            )}
          </div>
        </div>
        <p className="text-gray-300 text-sm">
          Advanced audience targeting for more personalized, engaging content
        </p>
      </CardHeader>

      {isExpanded && (
        <CardContent className="space-y-6">
          {/* Audience Challenges */}
          <div className="space-y-4">
            <div>
              <h3 className="text-white font-medium mb-2">Audience Challenges</h3>
              <p className="text-gray-300 text-sm mb-3">
                What problems or pain points does your audience face?
              </p>
            </div>

            {/* Suggested Challenges */}
            {getSuggestedChallenges().length > 0 && (
              <div className="space-y-2">
                <p className="text-sm text-blue-300">
                  <Lightbulb className="h-4 w-4 inline mr-1" />
                  Suggested based on your website:
                </p>
                <div className="flex flex-wrap gap-2">
                  {getSuggestedChallenges().map((challenge) => (
                    <Button
                      key={challenge}
                      variant="outline"
                      size="sm"
                      onClick={() => handleChallengeToggle(challenge)}
                      className="border-blue-400/30 bg-transparent text-blue-300 hover:bg-blue-500/20 hover:text-blue-200"
                    >
                      <Plus className="w-3 h-3 mr-1" />
                      {challenge}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {/* Challenge Options */}
            <div className="space-y-2">
              <p className="text-sm text-gray-400">Common challenges:</p>
              <div className="flex flex-wrap gap-2">
                {CHALLENGE_OPTIONS.map((challenge) => (
                  <Button
                    key={challenge}
                    variant={selectedChallenges.includes(challenge) ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleChallengeToggle(challenge)}
                    className={selectedChallenges.includes(challenge) 
                      ? "bg-purple-600 text-white hover:bg-purple-700" 
                      : "border-white/20 bg-transparent text-gray-300 hover:bg-white/10 hover:text-white"
                    }
                  >
                    {challenge}
                  </Button>
                ))}
              </div>
            </div>

            {/* Custom Challenge Input */}
            <div className="flex space-x-2">
              <input
                type="text"
                placeholder="Add custom challenge..."
                value={customChallenge}
                onChange={(e) => setCustomChallenge(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddCustomChallenge()}
                className="flex-1 bg-white/5 border border-white/20 rounded-md px-3 py-2 text-white placeholder-gray-400 text-sm"
              />
              <Button
                onClick={handleAddCustomChallenge}
                disabled={!customChallenge.trim()}
                size="sm"
                className="bg-purple-600 hover:bg-purple-700 text-white"
              >
                Add
              </Button>
            </div>

            {/* Selected Challenges */}
            {selectedChallenges.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm text-gray-400">Selected challenges:</p>
                <div className="flex flex-wrap gap-2">
                  {selectedChallenges.map((challenge) => (
                    <Badge
                      key={challenge}
                      variant="secondary"
                      className="bg-purple-600/20 text-purple-300 pr-1"
                    >
                      {challenge}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveChallenge(challenge)}
                        className="ml-1 h-auto p-0.5 hover:bg-red-500/20 text-purple-300 hover:text-red-300"
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Audience Aspirations */}
          <div className="space-y-4">
            <div>
              <h3 className="text-white font-medium mb-2">Audience Aspirations</h3>
              <p className="text-gray-300 text-sm mb-3">
                What are your audience's deeper desires and goals?
              </p>
            </div>

            <Textarea
              placeholder={getSuggestedAspirations() || "e.g., Achieve financial freedom and build a business that runs without them, allowing them to spend more time with family while making a meaningful impact in their industry..."}
              value={aspirations}
              onChange={(e) => handleAspirationsChange(e.target.value)}
              className="bg-white/5 border-white/20 text-white placeholder-gray-400 min-h-[100px]"
              maxLength={500}
            />
            
            {getSuggestedAspirations() && !aspirations.trim() && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleAspirationsChange(getSuggestedAspirations())}
                className="border-blue-400/30 bg-transparent text-blue-300 hover:bg-blue-500/20 hover:text-blue-200"
              >
                <Plus className="w-3 h-3 mr-1" />
                Use suggested aspiration
              </Button>
            )}
            
            <p className="text-xs text-gray-400">
              {aspirations.length}/500 characters
            </p>
          </div>

          <div className="text-xs text-gray-400 bg-white/5 rounded-lg p-3">
            <Lightbulb className="h-4 w-4 inline mr-1" />
            <strong>Pro tip:</strong> These settings help AI create more targeted, emotionally resonant content that speaks directly to your audience's specific situation and goals.
          </div>
        </CardContent>
      )}
    </Card>
  );
};

export default ContentAdvancedSettings;
