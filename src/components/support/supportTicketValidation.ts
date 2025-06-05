
interface FormData {
  fullName: string;
  email: string;
  subject: string;
  message: string;
  priority: string;
}

export const validateSupportTicketForm = (formData: FormData): Record<string, string> => {
  const newErrors: Record<string, string> = {};

  if (!formData.fullName.trim()) {
    newErrors.fullName = 'Full name is required';
  }

  if (!formData.email.trim()) {
    newErrors.email = 'Email is required';
  } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
    newErrors.email = 'Please enter a valid email address';
  }

  if (!formData.subject.trim()) {
    newErrors.subject = 'Subject is required';
  }

  if (!formData.message.trim()) {
    newErrors.message = 'Message is required';
  } else if (formData.message.trim().length < 10) {
    newErrors.message = 'Message must be at least 10 characters long';
  }

  return newErrors;
};
