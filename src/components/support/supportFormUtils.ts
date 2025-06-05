
import { User } from '@supabase/supabase-js';

export interface FormData {
  subject: string;
  message: string;
  priority: string;
  relatedFeature: string;
  accountType: string;
  fullName: string;
  email: string;
  files: File[];
}

export const initialFormData = (userEmail?: string): FormData => ({
  subject: '',
  message: '',
  priority: 'medium',
  relatedFeature: '',
  accountType: '',
  fullName: '',
  email: userEmail || '',
  files: []
});

export const validateForm = (formData: FormData, user: User | null) => {
  const errors: Partial<FormData> = {};

  if (!formData.subject.trim()) {
    errors.subject = 'Subject is required';
  }

  if (!formData.message.trim()) {
    errors.message = 'Message is required';
  } else if (formData.message.trim().length < 10) {
    errors.message = 'Message must be at least 10 characters long';
  }

  if (!user && !formData.email.trim()) {
    errors.email = 'Email is required';
  } else if (!user && formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
    errors.email = 'Please enter a valid email address';
  }

  if (!user && !formData.fullName.trim()) {
    errors.fullName = 'Full name is required';
  }

  return {
    errors,
    isValid: Object.keys(errors).length === 0
  };
};

export const responseTimeEstimates: Record<string, string> = {
  low: '2-3 business days',
  medium: '1-2 business days',
  high: 'Within 24 hours'
};
