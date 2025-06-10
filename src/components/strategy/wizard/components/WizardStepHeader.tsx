
import React from 'react';

interface WizardStepHeaderProps {
  currentStep: number;
  totalSteps: number;
}

const WizardStepHeader: React.FC<WizardStepHeaderProps> = ({ currentStep, totalSteps }) => {
  const getStepTitle = () => {
    switch (currentStep) {
      case 1: return "Who's Your Ideal Audience?";
      case 2: return "Set Your Goals";
      case 3: return "Choose Your Voice & Style";
      case 4: return "Set Your Publishing Schedule";
      case 5: return "Your Strategy Is Ready! 🎉";
      default: return "";
    }
  };

  const getStepSubtitle = () => {
    switch (currentStep) {
      case 1: return "Help us understand who you're creating content for so we can make it perfect for them.";
      case 2: return "What would you love your content to accomplish for you?";
      case 3: return "How should your content sound and feel?";
      case 4: return "How hands-on do you want to be with your content?";
      case 5: return "Here's what we'll use to create amazing content for you.";
      default: return "";
    }
  };

  return (
    <>
      <div className="text-center mb-6">
        <p className="text-gray-300">Step {currentStep} of {totalSteps}</p>
      </div>
      
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-white mb-2">
          {getStepTitle()}
        </h2>
        <p className="text-gray-300 text-lg">
          {getStepSubtitle()}
        </p>
      </div>
    </>
  );
};

export default WizardStepHeader;
