
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { SupportContactInfo } from './SupportContactInfo';
import { SupportSubjectPriority } from './SupportSubjectPriority';
import { SupportMessageField } from './SupportMessageField';
import { validateSupportTicketForm } from './supportTicketValidation';
import { useSupportTicketSubmission } from './useSupportTicketSubmission';

interface SupportTicketFormProps {
  onSuccess: () => void;
}

export const SupportTicketForm = ({ onSuccess }: SupportTicketFormProps) => {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    fullName: '',
    email: user?.email || '',
    subject: '',
    message: '',
    priority: 'medium'
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { submitTicket, isSubmitting } = useSupportTicketSubmission(() => {
    // Reset form
    setFormData({
      fullName: '',
      email: user?.email || '',
      subject: '',
      message: '',
      priority: 'medium'
    });
    setErrors({});
    onSuccess();
  });

  const handleFieldChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationErrors = validateSupportTicketForm(formData);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    await submitTicket(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <SupportContactInfo
        fullName={formData.fullName}
        email={formData.email}
        onFullNameChange={(value) => handleFieldChange('fullName', value)}
        onEmailChange={(value) => handleFieldChange('email', value)}
        errors={errors}
        isEmailDisabled={!!user?.email}
      />

      <SupportSubjectPriority
        subject={formData.subject}
        priority={formData.priority}
        onSubjectChange={(value) => handleFieldChange('subject', value)}
        onPriorityChange={(value) => handleFieldChange('priority', value)}
        errors={errors}
      />

      <SupportMessageField
        message={formData.message}
        onMessageChange={(value) => handleFieldChange('message', value)}
        errors={errors}
      />

      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={isSubmitting}
          className="bg-purple-600 hover:bg-purple-700 text-white px-8"
        >
          {isSubmitting ? (
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
              Submitting...
            </div>
          ) : (
            'Submit Ticket'
          )}
        </Button>
      </div>
    </form>
  );
};
