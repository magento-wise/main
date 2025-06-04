
import React, { useState, useEffect, useCallback } from 'react';
import { X, Upload, FileText, Image, AlertCircle, Clock, Lightbulb, Save } from 'lucide-react';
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

interface HelpArticle {
  title: string;
  description: string;
  url: string;
}

const helpArticles: Record<string, HelpArticle[]> = {
  technical: [
    { title: "Common Login Issues", description: "Troubleshoot authentication problems", url: "/help/login-issues" },
    { title: "Browser Compatibility", description: "Supported browsers and settings", url: "/help/browser-support" },
    { title: "Connection Problems", description: "Fix network and connectivity issues", url: "/help/connection" }
  ],
  billing: [
    { title: "Subscription Plans", description: "Compare features and pricing", url: "/help/plans" },
    { title: "Payment Methods", description: "Accepted payment options", url: "/help/payments" },
    { title: "Billing Cycles", description: "Understanding your billing schedule", url: "/help/billing-cycle" }
  ],
  feature: [
    { title: "Feature Roadmap", description: "See what's coming next", url: "/help/roadmap" },
    { title: "Submit Ideas", description: "How to suggest new features", url: "/help/feature-requests" },
    { title: "Beta Features", description: "Access experimental features", url: "/help/beta" }
  ],
  integration: [
    { title: "API Documentation", description: "Complete integration guide", url: "/help/api" },
    { title: "Webhook Setup", description: "Configure real-time notifications", url: "/help/webhooks" },
    { title: "Third-party Apps", description: "Connect with other services", url: "/help/integrations" }
  ]
};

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

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
  };

  const handleFiles = (files: File[]) => {
    const validFiles = files.filter(file => {
      const validTypes = ['image/png', 'image/jpeg', 'image/gif', 'application/pdf', 'application/msword', 'text/plain'];
      const maxSize = 10 * 1024 * 1024; // 10MB
      
      if (!validTypes.includes(file.type)) {
        toast({
          title: "Invalid file type",
          description: "Please use PNG, JPG, PDF, or DOC files",
          variant: "destructive",
        });
        return false;
      }
      
      if (file.size > maxSize) {
        toast({
          title: "File too large",
          description: "File size must be less than 10MB",
          variant: "destructive",
        });
        return false;
      }
      
      return true;
    });
    
    const totalSize = [...formData.files, ...validFiles].reduce((sum, file) => sum + file.size, 0);
    if (totalSize > 25 * 1024 * 1024) {
      toast({
        title: "Total size exceeded",
        description: "Total file size must be less than 25MB",
        variant: "destructive",
      });
      return;
    }
    
    setFormData(prev => ({
      ...prev,
      files: [...prev.files, ...validFiles],
    }));
  };

  const removeFile = (index: number) => {
    setFormData(prev => ({
      ...prev,
      files: prev.files.filter((_, i) => i !== index),
    }));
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

  const getFileIcon = (file: File) => {
    if (file.type.startsWith('image/')) {
      return <Image className="h-4 w-4" />;
    }
    return <FileText className="h-4 w-4" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const isFormValid = formData.subject && formData.message.length >= 10 && (user || formData.email);
  const currentHelpArticles = helpArticles[formData.subject] || [];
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
          {currentHelpArticles.length > 0 && (
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
              <div className="flex items-center gap-2 mb-3">
                <Lightbulb className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
                  Helpful Articles
                </span>
              </div>
              <div className="space-y-2">
                {currentHelpArticles.map((article, index) => (
                  <div key={index} className="text-sm">
                    <a 
                      href={article.url} 
                      className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {article.title}
                    </a>
                    <p className="text-gray-600 dark:text-gray-400">{article.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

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
            {errors.subject && (
              <p className="text-sm text-red-500 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                {errors.subject}
              </p>
            )}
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
              {errors.message && (
                <span className="text-red-500 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {errors.message}
                </span>
              )}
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
              {errors.email && (
                <p className="text-sm text-red-500 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {errors.email}
                </p>
              )}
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
          <div className="space-y-2">
            <Label>Attachments</Label>
            <div
              className={`border-2 border-dashed rounded-lg p-6 text-center transition-all duration-200 ${
                dragActive 
                  ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20 transform scale-[1.02]' 
                  : 'border-gray-300 hover:border-gray-400 dark:border-gray-700 dark:hover:border-gray-600'
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <Upload className={`h-8 w-8 mx-auto mb-2 transition-colors ${
                dragActive ? 'text-purple-500' : 'text-gray-400'
              }`} />
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                {dragActive ? 'Drop files here!' : 'Drop files here or click to browse'}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                PNG, JPG, PDF, DOC files up to 10MB each (25MB total)
              </p>
              <input
                type="file"
                multiple
                accept=".png,.jpg,.jpeg,.gif,.pdf,.doc,.docx,.txt"
                className="hidden"
                id="fileInput"
                onChange={(e) => {
                  if (e.target.files) {
                    handleFiles(Array.from(e.target.files));
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => document.getElementById('fileInput')?.click()}
              >
                Choose Files
              </Button>
            </div>

            {/* File List */}
            {formData.files.length > 0 && (
              <div className="space-y-2">
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  {formData.files.length} file(s) selected ({formatFileSize(formData.files.reduce((sum, file) => sum + file.size, 0))})
                </div>
                {formData.files.map((file, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg transition-all hover:bg-gray-100 dark:hover:bg-gray-700">
                    <div className="flex items-center gap-3">
                      {getFileIcon(file)}
                      <div>
                        <div className="text-sm font-medium">{file.name}</div>
                        <div className="text-xs text-gray-500">({formatFileSize(file.size)})</div>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeFile(index)}
                      className="hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900/20"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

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
