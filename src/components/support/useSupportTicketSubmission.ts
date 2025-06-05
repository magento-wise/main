
import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface FormData {
  fullName: string;
  email: string;
  subject: string;
  message: string;
  priority: string;
}

export const useSupportTicketSubmission = (onSuccess: () => void) => {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitTicket = async (formData: FormData) => {
    setIsSubmitting(true);

    try {
      console.log('Creating support ticket with data:', {
        full_name: formData.fullName,
        email: formData.email,
        subject: formData.subject,
        message: formData.message,
        priority: formData.priority,
        customer_id: user?.id || null
      });

      // Don't set customer_id if user is not authenticated to avoid foreign key constraint
      const insertData = {
        full_name: formData.fullName,
        email: formData.email,
        subject: formData.subject,
        message: formData.message,
        priority: formData.priority,
        ticket_number: `TEMP-${Date.now()}`,
        // Only set customer_id to null since we don't have a customers table record
        customer_id: null
      };

      const { data, error } = await supabase
        .from('support_tickets')
        .insert(insertData)
        .select();

      if (error) {
        console.error('Error creating support ticket:', error);
        throw error;
      }

      console.log('Support ticket created successfully:', data);

      toast({
        title: "Support ticket created successfully",
        description: `Your ticket has been submitted. We'll get back to you soon.`,
      });

      onSuccess();

      return true;
    } catch (error) {
      console.error('Error creating support ticket:', error);
      toast({
        title: "Error",
        description: "Unable to create support ticket. Please try again.",
        variant: "destructive",
      });
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    submitTicket,
    isSubmitting
  };
};
