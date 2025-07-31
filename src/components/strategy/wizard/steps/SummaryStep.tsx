
import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Target, Users, Palette, Calendar, ArrowLeft, Save } from 'lucide-react';
import { WizardFormData } from '../types/wizardTypes';

interface SummaryStepProps {
  formData: WizardFormData;
  onFinish: () => void;
  onEdit: () => void;
  isLoading: boolean;
}

const SummaryStep: React.FC<SummaryStepProps> = ({ 
  formData, 
  onFinish, 
  onEdit, 
  isLoading 
}) => {
  return (
    <div className="space-y-8">
      {/* Success Message */}
      <div className="text-center space-y-4">
        <div className="text-4xl">🎉</div>
        <div className="space-y-2">
          <p className="text-xl text-green-400 font-semibold">
            ✅ Perfect! We'll start creating personalized content that matches your strategy perfectly.
          </p>
          <div className="space-y-1 text-gray-300">
            <p>• Your first blog posts will be ready within 24 hours</p>
            <p>• Content will be optimized for your audience and goals</p>
            <p>• You can always fine-tune your strategy later</p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Goals Card */}
        <Card className="bg-white/5 border-white/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-white flex items-center">
              <Target className="h-4 w-4 inline mr-1" />
                              Your Goals
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {formData.contentGoals.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {formData.contentGoals.map((goal) => (
                  <Badge key={goal} className="bg-blue-500/20 text-blue-300 border-blue-500/30">
                    {goal}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-gray-400">No goals selected</p>
            )}
            
            {formData.audienceChallenges.length > 0 && (
              <div>
                <p className="text-gray-300 text-sm font-medium mb-2">Audience Challenges:</p>
                <div className="flex flex-wrap gap-2">
                  {formData.audienceChallenges.map((challenge) => (
                    <Badge key={challenge} className="bg-purple-500/20 text-purple-300 border-purple-500/30">
                      {challenge}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            
            {formData.secretDreams && (
              <div>
                <p className="text-gray-300 text-sm font-medium">Secret Dreams:</p>
                <p className="text-gray-400 text-sm">{formData.secretDreams}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Audience Card */}
        <Card className="bg-white/5 border-white/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-white flex items-center">
              <Users className="w-5 h-5 mr-2 text-green-400" />
              🧑 Your Audience
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {formData.targetAudience && (
              <div>
                <p className="text-gray-300 text-sm font-medium">Description:</p>
                <p className="text-gray-400 text-sm">{formData.targetAudience}</p>
              </div>
            )}
            
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-300 font-medium">Location:</p>
                <p className="text-gray-400">{formData.primaryLocation}</p>
              </div>
              <div>
                <p className="text-gray-300 font-medium">Age Range:</p>
                <p className="text-gray-400">{formData.ageRange}</p>
              </div>
            </div>
            
            {formData.interests.length > 0 && (
              <div>
                <p className="text-gray-300 text-sm font-medium mb-2">Interests:</p>
                <div className="flex flex-wrap gap-2">
                  {formData.interests.map((interest) => (
                    <Badge key={interest} className="bg-green-500/20 text-green-300 border-green-500/30">
                      {interest}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Style Card */}
        <Card className="bg-white/5 border-white/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-white flex items-center">
              <Palette className="h-4 w-4 inline mr-1" />
                              Your Style
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {formData.contentTone && (
              <div>
                <p className="text-gray-300 text-sm font-medium">Content Tone:</p>
                <p className="text-gray-400 text-sm">{formData.contentTone}</p>
              </div>
            )}
            
            {formData.contentTypes.length > 0 && (
              <div>
                <p className="text-gray-300 text-sm font-medium mb-2">Content Types:</p>
                <div className="flex flex-wrap gap-2">
                  {formData.contentTypes.map((type) => (
                    <Badge key={type} className="bg-purple-500/20 text-purple-300 border-purple-500/30">
                      {type}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            
            {formData.ctaStyle && (
              <div>
                <p className="text-gray-300 text-sm font-medium">CTA Style:</p>
                <p className="text-gray-400 text-sm">{formData.ctaStyle}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Publishing Plan Card */}
        <Card className="bg-white/5 border-white/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-white flex items-center">
              <Calendar className="w-5 h-5 mr-2 text-orange-400" />
              📅 Publishing Plan
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 gap-2 text-sm">
              <div>
                <p className="text-gray-300 font-medium">Frequency:</p>
                <p className="text-gray-400">{formData.publishingFrequency}</p>
              </div>
              <div>
                <p className="text-gray-300 font-medium">Approval:</p>
                <p className="text-gray-400">
                  {formData.approvalProcess === 'manual' ? 'Manual Review' : 'Auto-publish'}
                </p>
              </div>
              <div>
                <p className="text-gray-300 font-medium">Quality Level:</p>
                <p className="text-gray-400 capitalize">{formData.qualityLevel}</p>
              </div>
            </div>
            
            <div>
              <p className="text-gray-300 text-sm font-medium mb-2">Enabled Features:</p>
              <div className="flex flex-wrap gap-2">
                {formData.seoOptimization && (
                  <Badge className="bg-orange-500/20 text-orange-300 border-orange-500/30">
                    SEO Optimization
                  </Badge>
                )}
                {formData.featuredImages && (
                  <Badge className="bg-orange-500/20 text-orange-300 border-orange-500/30">
                    Featured Images
                  </Badge>
                )}
                {formData.qualityCheck && (
                  <Badge className="bg-orange-500/20 text-orange-300 border-orange-500/30">
                    Quality Check
                  </Badge>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row justify-center items-center gap-4 pt-6">
        <Button
          onClick={onEdit}
          variant="outline"
          className="bg-white/10 border-white/20 text-white hover:bg-white/20"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Edit My Strategy
        </Button>
        
        <Button
          onClick={onFinish}
          disabled={isLoading}
          size="lg"
          className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white px-8"
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 mr-2 animate-spin border-2 border-white border-t-transparent rounded-full" />
              Saving Strategy...
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              Save Strategy & Start Creating
            </>
          )}
        </Button>
        
        <Button
          variant="ghost"
          className="text-gray-400 hover:text-white"
        >
          Advanced Settings
        </Button>
      </div>
    </div>
  );
};

export default SummaryStep;
