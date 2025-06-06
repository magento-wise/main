
import { Customer } from '@/types/customer';

export interface WizardFormData {
  // Step 1: Target Audience
  targetAudience: string;
  ageRange: string;
  primaryLocation: string;
  websiteDomain: string;
  audienceInterests: string[];
  
  // Step 2: Goals & Pain Points
  contentGoals: string[];
  audiencePainPoints: string[];
  desiredAchievements: string;
  desiredEmotions: string[];
  
  // Step 3: Tone & Preferences
  contentTone: string;
  videoSources: string[];
  contentTypes: string[];
  postingFrequency: string;
  callToAction: string;
}

export const defaultFormData: WizardFormData = {
  targetAudience: '',
  ageRange: '',
  primaryLocation: '',
  websiteDomain: '',
  audienceInterests: [],
  contentGoals: [],
  audiencePainPoints: [],
  desiredAchievements: '',
  desiredEmotions: [],
  contentTone: '',
  videoSources: [],
  contentTypes: [],
  postingFrequency: '',
  callToAction: ''
};

export interface ContentStrategyWizardProps {
  customer: Customer;
  onUpdate: () => void;
}
