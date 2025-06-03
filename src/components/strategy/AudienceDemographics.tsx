
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Eye, Users } from 'lucide-react';
import QuickProfiles from './QuickProfiles';
import AudiencePreview from './AudiencePreview';

interface AudienceDemographicsProps {
  settings: any;
  onSettingsChange: (settings: any) => void;
}

export interface AudienceProfile {
  ageGroup: 'gen-z' | 'millennials' | 'gen-x' | 'baby-boomers';
  genderFocus: 'male' | 'female' | 'neutral';
  incomeLevel: 'budget' | 'middle' | 'premium';
  education: 'high-school' | 'university' | 'advanced';
  professionalLevel: 'entry' | 'mid-management' | 'executive' | 'entrepreneur';
  companySize: 'solopreneur' | 'small' | 'medium' | 'enterprise';
  techSavviness: 'beginner' | 'comfortable' | 'expert';
  lifestyle: 'fast-paced' | 'thoughtful' | 'balanced';
}

const AudienceDemographics: React.FC<AudienceDemographicsProps> = ({
  settings,
  onSettingsChange
}) => {
  const [showPreview, setShowPreview] = useState(false);
  
  const audienceProfile: AudienceProfile = settings.audienceProfile || {
    ageGroup: 'millennials',
    genderFocus: 'neutral',
    incomeLevel: 'middle',
    education: 'university',
    professionalLevel: 'mid-management',
    companySize: 'small',
    techSavviness: 'comfortable',
    lifestyle: 'balanced'
  };

  const handleProfileChange = (key: keyof AudienceProfile, value: string) => {
    const updatedProfile = { ...audienceProfile, [key]: value };
    onSettingsChange({
      ...settings,
      audienceProfile: updatedProfile
    });
  };

  const handleQuickProfileSelect = (template: AudienceProfile) => {
    onSettingsChange({
      ...settings,
      audienceProfile: template
    });
  };

  return (
    <div className="space-y-6">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Users className="w-5 h-5 mr-2" />
            Audience Demographics & Targeting
          </CardTitle>
          <CardDescription className="text-gray-300">
            📊 Define your ideal customer profile<br/>
            Build content that speaks directly to your audience
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex gap-3">
            <Button
              onClick={() => setShowPreview(!showPreview)}
              variant="outline"
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              <Eye className="w-4 h-4 mr-2" />
              {showPreview ? 'Hide Preview' : 'Preview Impact'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <QuickProfiles onProfileSelect={handleQuickProfileSelect} />

      {/* Age Group */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">👤 Age Group</CardTitle>
        </CardHeader>
        <CardContent>
          <RadioGroup
            value={audienceProfile.ageGroup}
            onValueChange={(value) => handleProfileChange('ageGroup', value)}
            className="space-y-3"
          >
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="gen-z" id="gen-z" className="mt-1" />
              <div>
                <Label htmlFor="gen-z" className="text-white font-medium">
                  Gen Z (18-27)
                </Label>
                <p className="text-gray-300 text-sm">Digital natives, quick content, trending topics</p>
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="millennials" id="millennials" className="mt-1" />
              <div>
                <Label htmlFor="millennials" className="text-white font-medium">
                  Millennials (28-43)
                </Label>
                <p className="text-gray-300 text-sm">Work-life balance, technology adoption</p>
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="gen-x" id="gen-x" className="mt-1" />
              <div>
                <Label htmlFor="gen-x" className="text-white font-medium">
                  Gen X (44-59)
                </Label>
                <p className="text-gray-300 text-sm">Career stability, family focus, practical solutions</p>
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="baby-boomers" id="baby-boomers" className="mt-1" />
              <div>
                <Label htmlFor="baby-boomers" className="text-white font-medium">
                  Baby Boomers (60+)
                </Label>
                <p className="text-gray-300 text-sm">Experience-based, traditional values, quality focus</p>
              </div>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>

      {/* Gender Focus */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">♂️♀️ Gender Focus</CardTitle>
        </CardHeader>
        <CardContent>
          <RadioGroup
            value={audienceProfile.genderFocus}
            onValueChange={(value) => handleProfileChange('genderFocus', value)}
            className="space-y-3"
          >
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="male" id="male-focused" className="mt-1" />
              <div>
                <Label htmlFor="male-focused" className="text-white font-medium">
                  Male-focused
                </Label>
                <p className="text-gray-300 text-sm">Data-driven, competitive language, achievement-oriented</p>
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="female" id="female-focused" className="mt-1" />
              <div>
                <Label htmlFor="female-focused" className="text-white font-medium">
                  Female-focused
                </Label>
                <p className="text-gray-300 text-sm">Community-building, collaborative tone, relationship-focused</p>
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="neutral" id="gender-neutral" className="mt-1" />
              <div>
                <Label htmlFor="gender-neutral" className="text-white font-medium">
                  Gender-neutral
                </Label>
                <p className="text-gray-300 text-sm">Inclusive language, diverse examples, universal appeal</p>
              </div>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>

      {/* Income Level */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">💰 Income Level</CardTitle>
        </CardHeader>
        <CardContent>
          <RadioGroup
            value={audienceProfile.incomeLevel}
            onValueChange={(value) => handleProfileChange('incomeLevel', value)}
            className="space-y-3"
          >
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="budget" id="budget" className="mt-1" />
              <div>
                <Label htmlFor="budget" className="text-white font-medium">
                  Budget-conscious
                </Label>
                <p className="text-gray-300 text-sm">Value emphasis, cost-saving tips, DIY solutions</p>
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="middle" id="middle-income" className="mt-1" />
              <div>
                <Label htmlFor="middle-income" className="text-white font-medium">
                  Middle-income
                </Label>
                <p className="text-gray-300 text-sm">Quality-price balance, smart investments, practical advice</p>
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="premium" id="premium" className="mt-1" />
              <div>
                <Label htmlFor="premium" className="text-white font-medium">
                  Premium
                </Label>
                <p className="text-gray-300 text-sm">Luxury positioning, exclusive content, high-end solutions</p>
              </div>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>

      {/* Education Level */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">🎓 Education Level</CardTitle>
        </CardHeader>
        <CardContent>
          <RadioGroup
            value={audienceProfile.education}
            onValueChange={(value) => handleProfileChange('education', value)}
            className="space-y-3"
          >
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="high-school" id="high-school" className="mt-1" />
              <div>
                <Label htmlFor="high-school" className="text-white font-medium">
                  High School
                </Label>
                <p className="text-gray-300 text-sm">Simple explanations, avoid jargon, step-by-step guidance</p>
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="university" id="university" className="mt-1" />
              <div>
                <Label htmlFor="university" className="text-white font-medium">
                  College/University
                </Label>
                <p className="text-gray-300 text-sm">Professional terminology, moderate complexity</p>
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="advanced" id="advanced" className="mt-1" />
              <div>
                <Label htmlFor="advanced" className="text-white font-medium">
                  Advanced/Professional
                </Label>
                <p className="text-gray-300 text-sm">Technical depth, research-backed, expert-level</p>
              </div>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>

      {/* Professional Level */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">💼 Professional Level</CardTitle>
        </CardHeader>
        <CardContent>
          <RadioGroup
            value={audienceProfile.professionalLevel}
            onValueChange={(value) => handleProfileChange('professionalLevel', value)}
            className="space-y-3"
          >
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="entry" id="entry-level" className="mt-1" />
              <div>
                <Label htmlFor="entry-level" className="text-white font-medium">
                  Entry-level
                </Label>
                <p className="text-gray-300 text-sm">Learning focus, career development, opportunity-seeking</p>
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="mid-management" id="mid-management" className="mt-1" />
              <div>
                <Label htmlFor="mid-management" className="text-white font-medium">
                  Mid-management
                </Label>
                <p className="text-gray-300 text-sm">Efficiency tips, team leadership, ROI-focused</p>
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="executive" id="executive" className="mt-1" />
              <div>
                <Label htmlFor="executive" className="text-white font-medium">
                  Executive/C-level
                </Label>
                <p className="text-gray-300 text-sm">Strategic thinking, innovation, industry leadership</p>
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="entrepreneur" id="entrepreneur" className="mt-1" />
              <div>
                <Label htmlFor="entrepreneur" className="text-white font-medium">
                  Entrepreneur
                </Label>
                <p className="text-gray-300 text-sm">Growth hacking, risk-taking, disruptive thinking</p>
              </div>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>

      {/* Company Size */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">🏢 Company Size</CardTitle>
        </CardHeader>
        <CardContent>
          <RadioGroup
            value={audienceProfile.companySize}
            onValueChange={(value) => handleProfileChange('companySize', value)}
            className="space-y-3"
          >
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="solopreneur" id="solopreneur" className="mt-1" />
              <div>
                <Label htmlFor="solopreneur" className="text-white font-medium">
                  Solopreneur
                </Label>
                <p className="text-gray-300 text-sm">Simple solutions, do-it-yourself, resource-conscious</p>
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="small" id="small-business" className="mt-1" />
              <div>
                <Label htmlFor="small-business" className="text-white font-medium">
                  Small Business (2-50)
                </Label>
                <p className="text-gray-300 text-sm">Growth-focused, limited resources, agility</p>
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="medium" id="medium-business" className="mt-1" />
              <div>
                <Label htmlFor="medium-business" className="text-white font-medium">
                  Medium Business (51-500)
                </Label>
                <p className="text-gray-300 text-sm">Process optimization, scaling challenges</p>
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="enterprise" id="enterprise" className="mt-1" />
              <div>
                <Label htmlFor="enterprise" className="text-white font-medium">
                  Enterprise (500+)
                </Label>
                <p className="text-gray-300 text-sm">Compliance, security, large-scale implementation</p>
              </div>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>

      {/* Tech Savviness */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">📱 Tech Savviness</CardTitle>
        </CardHeader>
        <CardContent>
          <RadioGroup
            value={audienceProfile.techSavviness}
            onValueChange={(value) => handleProfileChange('techSavviness', value)}
            className="space-y-3"
          >
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="beginner" id="tech-beginner" className="mt-1" />
              <div>
                <Label htmlFor="tech-beginner" className="text-white font-medium">
                  Tech Beginner
                </Label>
                <p className="text-gray-300 text-sm">Simple explanations, basic terminology, step-by-step guides</p>
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="comfortable" id="tech-comfortable" className="mt-1" />
              <div>
                <Label htmlFor="tech-comfortable" className="text-white font-medium">
                  Tech Comfortable
                </Label>
                <p className="text-gray-300 text-sm">Moderate technical content, feature explanations</p>
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="expert" id="tech-expert" className="mt-1" />
              <div>
                <Label htmlFor="tech-expert" className="text-white font-medium">
                  Tech Expert
                </Label>
                <p className="text-gray-300 text-sm">Advanced features, API references, technical deep-dives</p>
              </div>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>

      {/* Lifestyle Pace */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">⏰ Lifestyle Pace</CardTitle>
        </CardHeader>
        <CardContent>
          <RadioGroup
            value={audienceProfile.lifestyle}
            onValueChange={(value) => handleProfileChange('lifestyle', value)}
            className="space-y-3"
          >
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="fast-paced" id="fast-paced" className="mt-1" />
              <div>
                <Label htmlFor="fast-paced" className="text-white font-medium">
                  Fast-paced
                </Label>
                <p className="text-gray-300 text-sm">Quick wins, bullet points, immediate actionable tips</p>
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="thoughtful" id="thoughtful" className="mt-1" />
              <div>
                <Label htmlFor="thoughtful" className="text-white font-medium">
                  Thoughtful
                </Label>
                <p className="text-gray-300 text-sm">In-depth analysis, research-backed, comprehensive guides</p>
              </div>
            </div>
            <div className="flex items-start space-x-2">
              <RadioGroupItem value="balanced" id="balanced" className="mt-1" />
              <div>
                <Label htmlFor="balanced" className="text-white font-medium">
                  Balanced
                </Label>
                <p className="text-gray-300 text-sm">Practical advice with sufficient detail, moderate length</p>
              </div>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>

      {showPreview && (
        <AudiencePreview audienceProfile={audienceProfile} />
      )}
    </div>
  );
};

export default AudienceDemographics;
