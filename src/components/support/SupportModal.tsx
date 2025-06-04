
import React, { useState, useEffect, useCallback } from 'react';
import { Clock, Save } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { FileUpload } from './FileUpload';
import { HelpSuggestions } from './HelpSuggestions';
import { FormValidation } from './FormValidation';

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface FormData {
  subject: string;
  message: string;
  relatedFeature: string;
  priority: string;
  accountType: string;
  email: string;
  fullName: string;
  files: File[];
}

const responseTimeEstimates: Record<string, string> = {
  low: "2-3 business days",
  medium: "24-48 hours",
  high: "4-8 hours",
  urgent: "Within 2 hours"
};

export const SupportModal = ({ isOpen, onClose }: SupportModalProps) => {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [autoSaved, setAutoSaved] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    subject: '',
    message: '',
    relatedFeature: 'general',
    priority: 'medium',
    accountType: 'not-specified',
    email: user?.email || '',
    fullName: '',
    files: [],
  });
  const [errors, setErrors] = useState<Partial<FormData>>({});

  // Auto-save functionality
  const saveToLocalStorage = useCallback(() => {
    const draftKey = `support-draft-${user?.id || 'anonymous'}`;
    localStorage.setItem(draftKey, JSON.stringify({
      ...formData,
      files: [] // Don't save files to localStorage
    }));
    setAutoSaved(true);
    setTimeout(() => setAutoSaved(false), 2000);
  }, [formData, user?.id]);

  // Load draft from localStorage
  useEffect(() => {
    if (isOpen && user) {
      const draftKey = `support-draft-${user.id}`;
      const saved = localStorage.getItem(draftKey);
      if (saved) {
        try {
          const draft = JSON.parse(saved);
          setFormData(prev => ({ ...prev, ...draft, email: user.email || prev.email }));
        } catch (error) {
          console.error('Failed to load draft:', error);
        }
      }
    }
  }, [isOpen, user]);

  // Auto-save timer
  useEffect(() => {
    if (formData.message.length > 10 || formData.subject) {
      const timer = setTimeout(saveToLocalStorage, 3000);
      return () => clearTimeout(timer);
    }
  }, [formData.message, formData.subject, saveToLocalStorage]);

  const validateForm = () => {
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

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setIsSubmitting(true);
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const ticketId = `SN-${new Date().getFullYear()}-${Math.floor(Math.random() * 1000000).toString().padStart(6, '0')}`;
      
      toast({
        title: "Support ticket created successfully",
        description: `We'll respond within ${responseTimeEstimates[formData.priority]}. Ticket #${ticketId}`,
      });
      
      // Clear draft from localStorage
      const draftKey = `support-draft-${user?.id || 'anonymous'}`;
      localStorage.removeItem(draftKey);
      
      onClose();
      
      // Reset form
      setFormData({
        subject: '',
        message: '',
        relatedFeature: 'general',
        priority: 'medium',
        accountType: 'not-specified',
        email: user?.email || '',
        fullName: '',
        files: [],
      });
      setErrors({});
    } catch (error) {
      toast({
        title: "Error",
        description: "Unable to submit ticket. Please check your connection and try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isFormValid = formData.subject && formData.message.length >= 10 && (user || formData.email);
  const estimatedResponseTime = responseTimeEstimates[formData.priority];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-gray-900">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold flex items-center gap-2">
            Need Help?
            {autoSaved && (
              <span className="text-sm text-green-600 flex items-center gap-1 animate-fade-in">
                <Save className="h-3 w-3" />
                Draft saved
              </span>
            )}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Smart Help Suggestions */}
          <HelpSuggestions subject={formData.subject} />

          {/* Subject */}
          <div className="space-y-2">
            <Label htmlFor="subject">Subject *</Label>
            <Select value={formData.subject} onValueChange={(value) => setFormData(prev => ({ ...prev, subject: value }))}>
              <SelectTrigger>
                <SelectValue placeholder="Select a subject..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="technical">Technical Issue</SelectItem>
                <SelectItem value="billing">Billing Question</SelectItem>
                <SelectItem value="feature">Feature Request</SelectItem>
                <SelectItem value="account">Account Access Problem</SelectItem>
                <SelectItem value="integration">Integration Support</SelectItem>
                <SelectItem value="api">API Documentation</SelectItem>
                <SelectItem value="partnership">Partnership Inquiry</SelectItem>
                <SelectItem value="general">General Question</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
            <FormValidation error={errors.subject} />
          </div>

          {/* Message */}
          <div className="space-y-2">
            <Label htmlFor="message">Message *</Label>
            <Textarea
              id="message"
              placeholder="Please describe your question or issue in detail..."
              rows={5}
              value={formData.message}
              onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
              className="resize-none"
            />
            <div className="flex justify-between text-sm text-gray-500">
              <span>{formData.message.length} characters</span>
              <FormValidation error={errors.message} />
            </div>
          </div>

          {/* Related Feature */}
          <div className="space-y-2">
            <Label htmlFor="relatedFeature">Related Feature</Label>
            <Select value={formData.relatedFeature} onValueChange={(value) => setFormData(prev => ({ ...prev, relatedFeature: value }))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="general">General</SelectItem>
                <SelectItem value="content-creation">Content Creation</SelectItem>
                <SelectItem value="ai-tools">AI Tools</SelectItem>
                <SelectItem value="analytics">Analytics</SelectItem>
                <SelectItem value="social-publishing">Social Media Publishing</SelectItem>
                <SelectItem value="stock-analysis">Stock Analysis</SelectItem>
                <SelectItem value="dashboard">Dashboard</SelectItem>
                <SelectItem value="user-management">User Management</SelectItem>
                <SelectItem value="integrations">Integrations</SelectItem>
                <SelectItem value="mobile-app">Mobile App</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Priority with Response Time */}
          <div className="space-y-2">
            <Label htmlFor="priority">Priority Level</Label>
            <Select value={formData.priority} onValueChange={(value) => setFormData(prev => ({ ...prev, priority: value }))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low - General inquiry</SelectItem>
                <SelectItem value="medium">Medium - Standard support</SelectItem>
                <SelectItem value="high">High - Business impacting</SelectItem>
                <SelectItem value="urgent">Urgent - Critical issue</SelectItem>
              </SelectContent>
            </Select>
            {estimatedResponseTime && (
              <div className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400">
                <Clock className="h-3 w-3" />
                <span>Estimated response time: {estimatedResponseTime}</span>
              </div>
            )}
          </div>

          {/* Account Type */}
          <div className="space-y-2">
            <Label htmlFor="accountType">Account Type</Label>
            <Select value={formData.accountType} onValueChange={(value) => setFormData(prev => ({ ...prev, accountType: value }))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="not-specified">Not Specified</SelectItem>
                <SelectItem value="free">Free Plan</SelectItem>
                <SelectItem value="pro">Pro Plan</SelectItem>
                <SelectItem value="business">Business Plan</SelectItem>
                <SelectItem value="enterprise">Enterprise</SelectItem>
                <SelectItem value="trial">Trial User</SelectItem>
                <SelectItem value="prospect">Not Yet Customer</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email">Email {!user && '*'}</Label>
              <Input
                id="email"
                type="email"
                placeholder="your.email@example.com"
                value={formData.email}
                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                disabled={!!user}
              />
              <FormValidation error={errors.email} />
            </div>

            {/* Full Name */}
            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name</Label>
              <Input
                id="fullName"
                type="text"
                placeholder="Full Name (Optional)"
                value={formData.fullName}
                onChange={(e) => setFormData(prev => ({ ...prev, fullName: e.target.value }))}
              />
            </div>
          </div>

          {/* File Upload */}
          <FileUpload
            files={formData.files}
            onFilesChange={(files) => setFormData(prev => ({ ...prev, files }))}
            dragActive={dragActive}
            onDragStateChange={setDragActive}
          />

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!isFormValid || isSubmitting}
              className="min-w-24 relative"
            >
              {isSubmitting ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Sending...
                </div>
              ) : (
                'Send'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
