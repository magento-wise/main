
import React from 'react';

interface LoadingSpinnerProps {
  message: string;
  subMessage?: string;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ 
  message, 
  subMessage 
}) => (
  <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
    <div className="text-center max-w-md mx-auto p-6">
      <div className="relative mb-6">
        <div className="animate-spin rounded-full h-16 w-16 border-4 border-white/20 border-t-white mx-auto"></div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-8 h-8 bg-white/20 rounded-full animate-pulse"></div>
        </div>
      </div>
      <div className="text-white text-xl mb-2 font-medium">{message}</div>
      {subMessage && (
        <div className="text-gray-300 text-sm">{subMessage}</div>
      )}
    </div>
  </div>
);

export default LoadingSpinner;
