
export const responseTimeEstimates: Record<string, string> = {
  low: "2-3 business days",
  medium: "24-48 hours",
  high: "4-8 hours",
  urgent: "Within 2 hours"
};

export interface FormData {
  subject: string;
  message: string;
  relatedFeature: string;
  priority: string;
  accountType: string;
  email: string;
  fullName: string;
  files: File[];
}

export const initialFormData = (userEmail?: string): FormData => ({
  subject: '',
  message: '',
  relatedFeature: 'general',
  priority: 'medium',
  accountType: 'not-specified',
  email: userEmail || '',
  fullName: '',
  files: [],
});

export const validateForm = (formData: FormData, user: any): { errors: Partial<FormData>; isValid: boolean } => {
  const newErrors: Partial<FormData> = {};
  
  if (!formData.subject) {
    newErrors.subject = 'Please select a subject for your inquiry';
  }
  
  if (!formData.message || formData.message.length < 10) {
    newErrors.message = 'Message is required and must be at least 10 characters';
  }
  
  if (!user && !formData.email) {
    newErrors.email = 'Please provide a valid email address';
  }
  
  if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
    newErrors.email = 'Please provide a valid email address';
  }

  return { errors: newErrors, isValid: Object.keys(newErrors).length === 0 };
};
