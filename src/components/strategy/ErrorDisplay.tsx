
import React from 'react';

interface ErrorDisplayProps {
  error: Error;
  onRetry: () => void;
  onBackToAuth: () => void;
}

const ErrorDisplay: React.FC<ErrorDisplayProps> = ({ error, onRetry, onBackToAuth }) => (
  <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
    <div className="text-center max-w-md mx-auto p-6 bg-white/5 backdrop-blur-sm rounded-lg border border-white/10">
      <div className="text-red-400 text-4xl mb-4">⚠️</div>
      <div className="text-white text-xl mb-2 font-medium">Setup Error</div>
      <div className="text-gray-300 text-sm mb-6 bg-red-900/20 p-3 rounded border border-red-500/20">
        {error.message}
      </div>
      <div className="space-y-3">
        <button 
          onClick={onRetry}
          className="w-full px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-all duration-200 font-medium shadow-lg hover:shadow-xl"
        >
          Try Again
        </button>
        <button 
          onClick={onBackToAuth}
          className="w-full px-4 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-all duration-200 font-medium"
        >
          Back to Login
        </button>
      </div>
    </div>
  </div>
);

export default ErrorDisplay;
