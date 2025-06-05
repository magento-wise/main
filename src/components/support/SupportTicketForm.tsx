
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { FormValidation } from './FormValidation';

interface SupportTicketFormProps {
  onSuccess: () => void;
}

export const SupportTicketForm = ({ onSuccess }: SupportTicketFormProps) => {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    email: user?.email || '',
    subject: '',
    message: '',
    priority: 'medium'
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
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

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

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

      // Create ticket data object - include ticket_number as empty string for TypeScript, trigger will override it
      const ticketData = {
        full_name: formData.fullName,
        email: formData.email,
        subject: formData.subject,
        message: formData.message,
        priority: formData.priority,
        ticket_number: '', // Will be overridden by database trigger
        customer_id: user?.id || null
      };

      // Send the request to create the ticket
      const { data, error } = await supabase
        .from('support_tickets')
        .insert(ticketData)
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

      // Reset form
      setFormData({
        fullName: '',
        email: user?.email || '',
        subject: '',
        message: '',
        priority: 'medium'
      });
      setErrors({});

      // Switch to history tab
      onSuccess();

    } catch (error) {
      console.error('Error creating support ticket:', error);
      toast({
        title: "Error",
        description: "Unable to create support ticket. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFieldChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="fullName" className="text-white">Full Name *</Label>
          <Input
            id="fullName"
            type="text"
            value={formData.fullName}
            onChange={(e) => handleFieldChange('fullName', e.target.value)}
            placeholder="Enter your full name"
            className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
          />
          <FormValidation error={errors.fullName} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email" className="text-white">Email Address *</Label>
          <Input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => handleFieldChange('email', e.target.value)}
            placeholder="Enter your email address"
            className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
            disabled={!!user?.email}
          />
          <FormValidation error={errors.email} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="subject" className="text-white">Subject *</Label>
        <Select value={formData.subject} onValueChange={(value) => handleFieldChange('subject', value)}>
          <SelectTrigger className="bg-white/10 border-white/20 text-white">
            <SelectValue placeholder="Select a subject..." />
          </SelectTrigger>
          <SelectContent className="bg-slate-800 border-white/20">
            <SelectItem value="technical">Technical Issue</SelectItem>
            <SelectItem value="billing">Billing Question</SelectItem>
            <SelectItem value="feature">Feature Request</SelectItem>
            <SelectItem value="account">Account Access Issue</SelectItem>
            <SelectItem value="integration">Integration Support</SelectItem>
            <SelectItem value="api">API Documentation</SelectItem>
            <SelectItem value="partnership">Partnership Inquiry</SelectItem>
            <SelectItem value="general">General Question</SelectItem>
            <SelectItem value="other">Other</SelectItem>
          </SelectContent>
        </Select>
        <FormValidation error={errors.subject} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="priority" className="text-white">Priority</Label>
        <Select value={formData.priority} onValueChange={(value) => handleFieldChange('priority', value)}>
          <SelectTrigger className="bg-white/10 border-white/20 text-white">
            <SelectValue placeholder="Select priority" />
          </SelectTrigger>
          <SelectContent className="bg-slate-800 border-white/20">
            <SelectItem value="low">Low</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="high">High</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="message" className="text-white">Message *</Label>
        <Textarea
          id="message"
          value={formData.message}
          onChange={(e) => handleFieldChange('message', e.target.value)}
          placeholder="Describe your issue in detail..."
          rows={6}
          className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
        />
        <FormValidation error={errors.message} />
        <p className="text-xs text-gray-400">Minimum 10 characters required</p>
      </div>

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
