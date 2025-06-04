
import React from 'react';
import { AlertCircle } from 'lucide-react';

interface FormValidationProps {
  error?: string;
}

export const FormValidation = ({ error }: FormValidationProps) => {
  if (!error) return null;

  return (
    <p className="text-sm text-red-500 flex items-center gap-1">
      <AlertCircle className="h-3 w-3" />
      {error}
    </p>
  );
};
