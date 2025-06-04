
import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, ArrowRight, Youtube, User, Settings, Lock } from 'lucide-react';
import { useSetupForm } from '@/hooks/useSetupForm';
import PersonalInfoStep from './PersonalInfoStep';
import WordPressSetupStep from './WordPressSetupStep';
import YouTubeIntegrationStep from './YouTubeIntegrationStep';

const steps = [
  { 
    number: 1, 
    title: "Personal Info", 
    description: "Tell us about yourself and your business",
    icon: User,
    details: "We'll collect your contact information, company details, and industry to personalize your experience."
  },
  { 
    number: 2, 
    title: "WordPress Setup", 
    description: "Connect your WordPress site for publishing",
    icon: Settings,
    details: "⚠️ ONE-TIME SETUP: Link your WordPress blog where articles will be published. This connection cannot be changed later."
  },
  { 
    number: 3, 
    title: "YouTube Integration", 
    description: "Add YouTube API key to fetch channel data",
    icon: Youtube,
    details: "Connect to YouTube API to get real channel names, subscriber counts, and video information for better content generation."
  }
];

const SetupForm = () => {
  const {
    currentStep,
    setCurrentStep,
    setupData,
    isSubmitting,
    handleInputChange,
    handleNext,
    handleComplete
  } = useSetupForm();

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <PersonalInfoStep
            setupData={setupData}
            onInputChange={handleInputChange}
          />
        );
      case 2:
        return (
          <WordPressSetupStep
            setupData={setupData}
            onInputChange={handleInputChange}
          />
        );
      case 3:
        return (
          <YouTubeIntegrationStep
            setupData={setupData}
            onInputChange={handleInputChange}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">
          Welcome to <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">Authority Rank</span>
        </h1>
        <p className="text-gray-300">Let's set up your account to start building authority</p>
      </div>

      {/* Progress Steps */}
      <div className="flex justify-center mb-8">
        <div className="flex items-center space-x-4">
          {steps.map((step, index) => (
            <div key={step.number} className="flex items-center">
              <div className={`flex items-center justify-center w-12 h-12 rounded-full border-2 ${
                currentStep >= step.number 
                  ? 'bg-blue-500 border-blue-500 text-white' 
                  : 'border-gray-400 text-gray-400'
              }`}>
                {currentStep > step.number ? (
                  <CheckCircle className="w-6 h-6" />
                ) : (
                  <step.icon className="w-5 h-5" />
                )}
              </div>
              {index < steps.length - 1 && (
                <div className={`w-16 h-0.5 mx-3 ${
                  currentStep > step.number ? 'bg-blue-500' : 'bg-gray-400'
                }`} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Step Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {steps.map((step) => (
          <Card key={step.number} className={`bg-white/5 backdrop-blur-md border-white/10 ${
            currentStep === step.number ? 'ring-2 ring-blue-500' : ''
          }`}>
            <CardHeader className="pb-3">
              <CardTitle className="text-white text-sm flex items-center">
                <step.icon className="w-4 h-4 mr-2" />
                {step.title}
                {step.number === 2 && <Lock className="w-3 h-3 ml-2 text-yellow-400" />}
              </CardTitle>
              <CardDescription className="text-gray-300 text-xs">
                {step.description}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="text-gray-400 text-xs">{step.details}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Setup Card */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-white flex items-center justify-center">
            {React.createElement(steps[currentStep - 1].icon, { className: "w-6 h-6 mr-2" })}
            {steps[currentStep - 1].title}
            {currentStep === 2 && <Lock className="w-5 h-5 ml-2 text-yellow-400" />}
          </CardTitle>
          <CardDescription className="text-gray-300">
            {steps[currentStep - 1].description}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {renderStepContent()}

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-8">
            <Button
              onClick={() => setCurrentStep(currentStep - 1)}
              disabled={currentStep === 1}
              variant="outline"
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              Previous
            </Button>
            
            {currentStep < 3 ? (
              <Button
                onClick={handleNext}
                className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold"
              >
                Next <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              <Button
                onClick={handleComplete}
                disabled={isSubmitting}
                className="bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white font-semibold"
              >
                {isSubmitting ? "Setting up..." : "Complete Setup"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SetupForm;
