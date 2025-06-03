
import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useSetupForm } from '@/hooks/useSetupForm';
import ProgressSteps from '@/components/setup/ProgressSteps';
import StepOverview from '@/components/setup/StepOverview';
import SetupCard from '@/components/setup/SetupCard';

const Setup = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const {
    currentStep,
    setCurrentStep,
    setupData,
    isSubmitting,
    handleInputChange,
    handleNext,
    handleComplete
  } = useSetupForm();

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 py-12">
      <div className="container mx-auto px-6">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">
              Welcome to <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">MagazineCraft</span>
            </h1>
            <p className="text-gray-300">Let's set up your account to start building authority</p>
          </div>

          {/* Progress Steps */}
          <ProgressSteps currentStep={currentStep} />

          {/* Step Overview */}
          <StepOverview currentStep={currentStep} />

          {/* Setup Card */}
          <SetupCard
            currentStep={currentStep}
            setCurrentStep={setCurrentStep}
            setupData={setupData}
            isSubmitting={isSubmitting}
            onInputChange={handleInputChange}
            onNext={handleNext}
            onComplete={handleComplete}
          />
        </div>
      </div>
    </div>
  );
};

export default Setup;
