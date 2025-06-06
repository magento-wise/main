
import { toast } from '@/hooks/use-toast';
import { StrategySettings } from './types';

export const useStrategyQuickSetup = (setSettings: (updater: (prev: StrategySettings) => StrategySettings) => void) => {
  const handleQuickSetup = (industryType: string) => {
    const quickSetups = {
      b2b: {
        contentGoal: 'leadGeneration',
        messageStyle: ['rational', 'authoritative'],
        contentDepth: 'stepByStep',
        communicationStyle: 'formal',
        audienceProfile: {
          ageGroup: 'gen-x',
          genderFocus: 'neutral',
          incomeLevel: 'premium',
          education: 'advanced',
          professionalLevel: 'executive',
          companySize: 'enterprise',
          techSavviness: 'comfortable',
          lifestyle: 'fast-paced'
        }
      },
      ecommerce: {
        contentGoal: 'leadGeneration',
        messageStyle: ['emotional', 'educational'],
        contentDepth: 'overview',
        communicationStyle: 'conversational',
        audienceProfile: {
          ageGroup: 'millennials',
          genderFocus: 'neutral',
          incomeLevel: 'middle',
          education: 'university',
          professionalLevel: 'mid-management',
          companySize: 'small',
          techSavviness: 'comfortable',
          lifestyle: 'balanced'
        }
      },
      tech: {
        contentGoal: 'brandBuilding',
        messageStyle: ['educational', 'authoritative'],
        contentDepth: 'deepAnalysis',
        communicationStyle: 'semiformal',
        audienceProfile: {
          ageGroup: 'millennials',
          genderFocus: 'neutral',
          incomeLevel: 'middle',
          education: 'advanced',
          professionalLevel: 'entrepreneur',
          companySize: 'small',
          techSavviness: 'expert',
          lifestyle: 'fast-paced'
        }
      },
      health: {
        contentGoal: 'education',
        messageStyle: ['educational', 'authoritative'],
        contentDepth: 'stepByStep',
        communicationStyle: 'formal',
        audienceProfile: {
          ageGroup: 'gen-x',
          genderFocus: 'neutral',
          incomeLevel: 'middle',
          education: 'advanced',
          professionalLevel: 'mid-management',
          companySize: 'medium',
          techSavviness: 'comfortable',
          lifestyle: 'thoughtful'
        }
      }
    };

    const setup = quickSetups[industryType as keyof typeof quickSetups];
    if (setup) {
      setSettings(prev => ({ ...prev, ...setup }));
      toast({
        title: "Quick Setup Applied",
        description: `${industryType.toUpperCase()} strategy template has been applied.`
      });
    }
  };

  return { handleQuickSetup };
};
