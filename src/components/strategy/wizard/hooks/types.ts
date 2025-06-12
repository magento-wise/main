
export interface GeneratedStrategy {
  contentGoals: string[];
  targetAudience: string;
  toneStyle: string[];
  contentTopics: string[];
  callToActions: string[];
  brandColors: {
    primary: string;
    secondary: string;
    accent?: string;
  };
  visualStyle: string;
}

export interface BrandColors {
  primary: string;
  secondary: string;
  accent?: string;
}

export interface WizardState {
  currentStage: number;
  websiteUrl: string;
  isAnalyzing: boolean;
  analysisComplete: boolean;
  error: string;
  generatedStrategy: GeneratedStrategy;
  brandColors: BrandColors;
}
