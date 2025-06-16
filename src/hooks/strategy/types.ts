
import { AudienceProfile } from '@/components/strategy/AudienceDemographics';

export interface VisualDesign {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  fontStyle: 'modern' | 'classic' | 'playful' | 'minimal';
  logoStyle: 'text' | 'icon' | 'combination';
  brandPersonality: string[];
}

export interface StrategySettings {
  contentGoal: string;
  messageStyle: string[];
  audienceProfile: AudienceProfile;
  contentDepth: string;
  communicationStyle: string;
  campaignStrategy: string;
  contentLength: string;
  language: string;
  customPrompt: string;
  visualDesign: VisualDesign;
  enableLLMO: boolean;
}

export const defaultStrategySettings: StrategySettings = {
  contentGoal: 'brandBuilding',
  messageStyle: ['professional'],
  audienceProfile: {
    ageGroup: 'millennials',
    genderFocus: 'neutral',
    incomeLevel: 'middle',
    education: 'university',
    professionalLevel: 'mid-management',
    companySize: 'medium',
    techSavviness: 'comfortable',
    lifestyle: 'balanced'
  },
  contentDepth: 'comprehensive',
  communicationStyle: 'professional',
  campaignStrategy: 'standalone',
  contentLength: 'medium',
  language: 'english',
  customPrompt: '',
  visualDesign: {
    primaryColor: '#6366f1',
    secondaryColor: '#8b5cf6',
    accentColor: '#06b6d4',
    fontStyle: 'modern',
    logoStyle: 'combination',
    brandPersonality: ['professional', 'innovative']
  },
  enableLLMO: false
};
