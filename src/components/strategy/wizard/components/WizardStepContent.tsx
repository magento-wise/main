
import React from 'react';
import { WizardFormData } from '../types/wizardTypes';
import AudienceStep from '../steps/AudienceStep';
import GoalsStep from '../steps/GoalsStep';
import StyleStep from '../steps/StyleStep';
import PublishingStep from '../steps/PublishingStep';
import SummaryStep from '../steps/SummaryStep';

interface WizardStepContentProps {
  currentStep: number;
  formData: WizardFormData;
  updateFormData: (field: keyof WizardFormData, value: any) => void;
  onFinish: () => void;
  onEdit: () => void;
  isLoading: boolean;
}

const WizardStepContent: React.FC<WizardStepContentProps> = ({
  currentStep,
  formData,
  updateFormData,
  onFinish,
  onEdit,
  isLoading
}) => {
  switch (currentStep) {
    case 1:
      return (
        <AudienceStep
          formData={formData}
          updateFormData={updateFormData}
        />
      );
    case 2:
      return (
        <GoalsStep
          formData={formData}
          updateFormData={updateFormData}
        />
      );
    case 3:
      return (
        <StyleStep
          formData={formData}
          updateFormData={updateFormData}
        />
      );
    case 4:
      return (
        <PublishingStep
          formData={formData}
          updateFormData={updateFormData}
        />
      );
    case 5:
      return (
        <SummaryStep
          formData={formData}
          onFinish={onFinish}
          onEdit={onEdit}
          isLoading={isLoading}
        />
      );
    default:
      return null;
  }
};

export default WizardStepContent;
