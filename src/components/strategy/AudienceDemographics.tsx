import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Users } from 'lucide-react';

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

interface AudienceDemographicsProps {
  audienceProfile: AudienceProfile;
  onAudienceProfileChange: (profile: AudienceProfile) => void;
}

const AudienceDemographics: React.FC<AudienceDemographicsProps> = ({
  audienceProfile,
  onAudienceProfileChange
}) => {
  const handleProfileChange = (key: keyof AudienceProfile, value: any) => {
    onAudienceProfileChange({
      ...audienceProfile,
      [key]: value
    });
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Users className="w-5 h-5 mr-2" />
          Target Audience Demographics
        </CardTitle>
        <CardDescription className="text-gray-300">
          Define your ideal audience to personalize content tone and style
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label className="text-white">Age Group</Label>
            <Select
              value={audienceProfile.ageGroup}
              onValueChange={(value) => handleProfileChange('ageGroup', value)}
            >
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-white/20">
                <SelectItem value="gen-z">Gen Z (18-27)</SelectItem>
                <SelectItem value="millennials">Millennials (28-43)</SelectItem>
                <SelectItem value="gen-x">Gen X (44-59)</SelectItem>
                <SelectItem value="baby-boomers">Baby Boomers (60+)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-white">Gender Focus</Label>
            <Select
              value={audienceProfile.genderFocus}
              onValueChange={(value) => handleProfileChange('genderFocus', value)}
            >
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-white/20">
                <SelectItem value="neutral">Gender Neutral</SelectItem>
                <SelectItem value="male">Male-focused</SelectItem>
                <SelectItem value="female">Female-focused</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-white">Income Level</Label>
            <Select
              value={audienceProfile.incomeLevel}
              onValueChange={(value) => handleProfileChange('incomeLevel', value)}
            >
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-white/20">
                <SelectItem value="budget">Budget-conscious</SelectItem>
                <SelectItem value="middle">Middle income</SelectItem>
                <SelectItem value="premium">Premium/High income</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-white">Education Level</Label>
            <Select
              value={audienceProfile.education}
              onValueChange={(value) => handleProfileChange('education', value)}
            >
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-white/20">
                <SelectItem value="high-school">High School</SelectItem>
                <SelectItem value="university">University/College</SelectItem>
                <SelectItem value="advanced">Advanced/Graduate</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-white">Professional Level</Label>
            <Select
              value={audienceProfile.professionalLevel}
              onValueChange={(value) => handleProfileChange('professionalLevel', value)}
            >
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-white/20">
                <SelectItem value="entry">Entry Level</SelectItem>
                <SelectItem value="mid-management">Mid-Management</SelectItem>
                <SelectItem value="executive">Executive</SelectItem>
                <SelectItem value="entrepreneur">Entrepreneur</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-white">Company Size</Label>
            <Select
              value={audienceProfile.companySize}
              onValueChange={(value) => handleProfileChange('companySize', value)}
            >
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-white/20">
                <SelectItem value="solopreneur">Solopreneur</SelectItem>
                <SelectItem value="small">Small (2-50)</SelectItem>
                <SelectItem value="medium">Medium (51-500)</SelectItem>
                <SelectItem value="enterprise">Enterprise (500+)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-white">Tech Savviness</Label>
            <Select
              value={audienceProfile.techSavviness}
              onValueChange={(value) => handleProfileChange('techSavviness', value)}
            >
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-white/20">
                <SelectItem value="beginner">Beginner</SelectItem>
                <SelectItem value="comfortable">Comfortable</SelectItem>
                <SelectItem value="expert">Expert</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-white">Lifestyle</Label>
            <Select
              value={audienceProfile.lifestyle}
              onValueChange={(value) => handleProfileChange('lifestyle', value)}
            >
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-white/20">
                <SelectItem value="fast-paced">Fast-paced</SelectItem>
                <SelectItem value="thoughtful">Thoughtful</SelectItem>
                <SelectItem value="balanced">Balanced</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AudienceDemographics;
