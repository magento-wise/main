
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { AudienceProfile } from './AudienceDemographics';

interface QuickProfilesProps {
  onProfileSelect: (profile: AudienceProfile) => void;
}

const QuickProfiles: React.FC<QuickProfilesProps> = ({ onProfileSelect }) => {
  const audienceTemplates: Record<string, AudienceProfile> = {
    'B2B Decision Maker': {
      ageGroup: 'gen-x',
      genderFocus: 'neutral',
      incomeLevel: 'premium',
      education: 'advanced',
      professionalLevel: 'executive',
      companySize: 'enterprise',
      techSavviness: 'comfortable',
      lifestyle: 'fast-paced'
    },
    'Working Professional': {
      ageGroup: 'millennials',
      genderFocus: 'neutral',
      incomeLevel: 'middle',
      education: 'university',
      professionalLevel: 'mid-management',
      companySize: 'medium',
      techSavviness: 'comfortable',
      lifestyle: 'balanced'
    },
    'Tech Entrepreneur': {
      ageGroup: 'millennials',
      genderFocus: 'neutral',
      incomeLevel: 'middle',
      education: 'university',
      professionalLevel: 'entrepreneur',
      companySize: 'small',
      techSavviness: 'expert',
      lifestyle: 'fast-paced'
    },
    'Small Business Owner': {
      ageGroup: 'gen-x',
      genderFocus: 'neutral',
      incomeLevel: 'middle',
      education: 'university',
      professionalLevel: 'entrepreneur',
      companySize: 'small',
      techSavviness: 'comfortable',
      lifestyle: 'balanced'
    },
    'Growth Executive': {
      ageGroup: 'millennials',
      genderFocus: 'neutral',
      incomeLevel: 'premium',
      education: 'advanced',
      professionalLevel: 'executive',
      companySize: 'medium',
      techSavviness: 'comfortable',
      lifestyle: 'fast-paced'
    },
    'Innovation Leader': {
      ageGroup: 'gen-x',
      genderFocus: 'neutral',
      incomeLevel: 'premium',
      education: 'advanced',
      professionalLevel: 'executive',
      companySize: 'enterprise',
      techSavviness: 'expert',
      lifestyle: 'thoughtful'
    }
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white">🚀 Quick Audience Profiles</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-gray-300 text-sm mb-4">
          Click any profile to auto-fill demographics below
        </p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {Object.entries(audienceTemplates).map(([name, profile]) => (
            <Button
              key={name}
              variant="outline"
              onClick={() => onProfileSelect(profile)}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20 text-left h-auto p-3"
            >
              <div>
                <div className="font-medium text-sm">
                  {name.includes('B2B') && '💼 '}
                  {name.includes('Professional') && '👩‍💼 '}
                  {name.includes('Tech') && '🚀 '}
                  {name.includes('Business') && '🏠 '}
                  {name.includes('Growth') && '📈 '}
                  {name.includes('Innovation') && '💡 '}
                  {name}
                </div>
              </div>
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default QuickProfiles;
