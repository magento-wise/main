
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
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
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

  // Get customer data
  const { data: customer } = useQuery({
    queryKey: ['customer', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', user.id)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!user
  });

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
      // Prepare attachments array (in a real implementation, you'd upload files to storage first)
      const attachments = formData.files.map(file => ({
        name: file.name,
        size: file.size,
        type: file.type
      }));

      const { data, error } = await supabase
        .from('support_tickets')
        .insert({
          customer_id: customer?.id || null,
          subject: formData.subject,
          message: formData.message,
          priority: formData.priority,
          related_feature: formData.relatedFeature,
          account_type: formData.accountType,
          email: formData.email,
          full_name: formData.fullName,
          attachments: attachments
        })
        .select()
        .single();

      if (error) throw error;
      
      toast({
        title: "קריאת שירות נוצרה בהצלחה",
        description: `נענה תוך ${responseTimeEstimates[formData.priority]}. מספר קריאה: ${data.ticket_number}`,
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
      console.error('Error creating support ticket:', error);
      toast({
        title: "שגיאה",
        description: "לא ניתן ליצור קריאת שירות. אנא בדוק את החיבור ונסה שוב.",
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
            צריך עזרה?
            {autoSaved && (
              <span className="text-sm text-green-600 flex items-center gap-1 animate-fade-in">
                <Save className="h-3 w-3" />
                טיוטה נשמרה
              </span>
            )}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Smart Help Suggestions */}
          <HelpSuggestions subject={formData.subject} />

          {/* Subject */}
          <div className="space-y-2">
            <Label htmlFor="subject">נושא *</Label>
            <Select value={formData.subject} onValueChange={(value) => setFormData(prev => ({ ...prev, subject: value }))}>
              <SelectTrigger>
                <SelectValue placeholder="בחר נושא..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="technical">בעיה טכנית</SelectItem>
                <SelectItem value="billing">שאלת חיוב</SelectItem>
                <SelectItem value="feature">בקשת תכונה</SelectItem>
                <SelectItem value="account">בעיית גישה לחשבון</SelectItem>
                <SelectItem value="integration">תמיכה באינטגרציה</SelectItem>
                <SelectItem value="api">תיעוד API</SelectItem>
                <SelectItem value="partnership">פנייה לשותפות</SelectItem>
                <SelectItem value="general">שאלה כללית</SelectItem>
                <SelectItem value="other">אחר</SelectItem>
              </SelectContent>
            </Select>
            <FormValidation error={errors.subject} />
          </div>

          {/* Message */}
          <div className="space-y-2">
            <Label htmlFor="message">הודעה *</Label>
            <Textarea
              id="message"
              placeholder="אנא תאר את השאלה או הבעיה בפירוט..."
              rows={5}
              value={formData.message}
              onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
              className="resize-none"
            />
            <div className="flex justify-between text-sm text-gray-500">
              <span>{formData.message.length} תווים</span>
              <FormValidation error={errors.message} />
            </div>
          </div>

          {/* Related Feature */}
          <div className="space-y-2">
            <Label htmlFor="relatedFeature">תכונה קשורה</Label>
            <Select value={formData.relatedFeature} onValueChange={(value) => setFormData(prev => ({ ...prev, relatedFeature: value }))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="general">כללי</SelectItem>
                <SelectItem value="content-creation">יצירת תוכן</SelectItem>
                <SelectItem value="ai-tools">כלי AI</SelectItem>
                <SelectItem value="analytics">אנליטיקס</SelectItem>
                <SelectItem value="social-publishing">פרסום ברשתות חברתיות</SelectItem>
                <SelectItem value="stock-analysis">ניתוח מניות</SelectItem>
                <SelectItem value="dashboard">לוח בקרה</SelectItem>
                <SelectItem value="user-management">ניהול משתמשים</SelectItem>
                <SelectItem value="integrations">אינטגרציות</SelectItem>
                <SelectItem value="mobile-app">אפליקציה ניידת</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Priority with Response Time */}
          <div className="space-y-2">
            <Label htmlFor="priority">רמת עדיפות</Label>
            <Select value={formData.priority} onValueChange={(value) => setFormData(prev => ({ ...prev, priority: value }))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">נמוכה - פנייה כללית</SelectItem>
                <SelectItem value="medium">בינונית - תמיכה רגילה</SelectItem>
                <SelectItem value="high">גבוהה - משפיע על העסק</SelectItem>
                <SelectItem value="urgent">דחוף - בעיה קריטית</SelectItem>
              </SelectContent>
            </Select>
            {estimatedResponseTime && (
              <div className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400">
                <Clock className="h-3 w-3" />
                <span>זמן מענה משוער: {estimatedResponseTime}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email">אימייל {!user && '*'}</Label>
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
              <Label htmlFor="fullName">שם מלא</Label>
              <Input
                id="fullName"
                type="text"
                placeholder="שם מלא (אופציונלי)"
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
              ביטול
            </Button>
            <Button
              type="submit"
              disabled={!isFormValid || isSubmitting}
              className="min-w-24 relative"
            >
              {isSubmitting ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  שולח...
                </div>
              ) : (
                'שלח'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
