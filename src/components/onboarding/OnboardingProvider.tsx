
import React from 'react';
import OnboardingOverlay from './OnboardingOverlay';

interface OnboardingProviderProps {
  children: React.ReactNode;
}

const OnboardingProvider = ({ children }: OnboardingProviderProps) => {
  return (
    <>
      {children}
      <OnboardingOverlay />
    </>
  );
};

export default OnboardingProvider;
