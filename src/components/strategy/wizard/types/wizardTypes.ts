
export interface WizardFormData {
  // Step 1: Audience
  targetAudience: string;
  primaryLocation: string;
  ageRange: string;
  interests: string[];
  
  // Step 2: Goals
  contentGoals: string[];
  audienceChallenges: string[];
  secretDreams: string;
  
  // Step 3: Style
  contentTone: string;
  contentTypes: string[];
  ctaStyle: string;
  
  // Step 4: Publishing
  publishingFrequency: string;
  approvalProcess: 'manual' | 'auto';
  seoOptimization: boolean;
  featuredImages: boolean;
  qualityCheck: boolean;
  qualityLevel: 'basic' | 'standard' | 'premium';
}

export const defaultFormData: WizardFormData = {
  // Step 1
  targetAudience: '',
  primaryLocation: 'Global',
  ageRange: '25–34',
  interests: [],
  
  // Step 2
  contentGoals: [],
  audienceChallenges: [],
  secretDreams: '',
  
  // Step 3
  contentTone: '',
  contentTypes: [],
  ctaStyle: '',
  
  // Step 4
  publishingFrequency: 'Once a week',
  approvalProcess: 'manual',
  seoOptimization: true,
  featuredImages: true,
  qualityCheck: true,
  qualityLevel: 'standard'
};

export interface ContentStrategyWizardProps {
  customer: any;
  onUpdate: () => void;
}
