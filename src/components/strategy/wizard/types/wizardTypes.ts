
export interface WizardFormData {
  // Step 1: Audience
  targetAudience: string;
  ageRange: string;
  primaryLocation: string;
  
  // Step 2: Goals
  contentGoals: string[];
  audiencePainPoints: string[];
  desiredAchievements: string;
  
  // Step 3: Tone
  contentTone: string;
  desiredEmotions: string[];
  contentTypes: string[];
  videoSources: string[];
  callToAction: string;
}

export const defaultFormData: WizardFormData = {
  // Step 1
  targetAudience: '',
  ageRange: '',
  primaryLocation: '',
  
  // Step 2
  contentGoals: [],
  audiencePainPoints: [],
  desiredAchievements: '',
  
  // Step 3
  contentTone: '',
  desiredEmotions: [],
  contentTypes: [],
  videoSources: [],
  callToAction: ''
};

export interface ContentStrategyWizardProps {
  customer: any;
  onUpdate: () => void;
}
