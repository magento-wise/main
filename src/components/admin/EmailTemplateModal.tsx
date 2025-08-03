import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Send, Save, RotateCcw } from 'lucide-react';
import { EmailTemplate, useUpdateEmailTemplate, useSendTestEmail } from '@/hooks/useEmailData';

interface EmailTemplateModalProps {
  template: EmailTemplate | null;
  isOpen: boolean;
  onClose: () => void;
}

const EmailTemplateModal: React.FC<EmailTemplateModalProps> = ({ template, isOpen, onClose }) => {
  const [formData, setFormData] = useState({
    template_name: '',
    subject_line: '',
    body_content: '',
    status: 'active' as 'active' | 'draft' | 'inactive',
  });
  const [testEmail, setTestEmail] = useState('');

  const updateTemplate = useUpdateEmailTemplate();
  const sendTestEmail = useSendTestEmail();

  useEffect(() => {
    if (template) {
      setFormData({
        template_name: template.template_name,
        subject_line: template.subject_line,
        body_content: template.body_content,
        status: template.status,
      });
    }
  }, [template]);

  const handleSave = () => {
    if (!template) return;
    
    updateTemplate.mutate({
      id: template.id,
      ...formData,
    });
  };

  const handleSendTest = () => {
    if (!template || !testEmail) return;
    
    sendTestEmail.mutate({
      templateId: template.id,
      testEmail,
    });
  };

  const handleReset = () => {
    if (template) {
      setFormData({
        template_name: template.template_name,
        subject_line: template.subject_line,
        body_content: template.body_content,
        status: template.status,
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl bg-slate-800 border-slate-700">
        <DialogHeader>
          <DialogTitle className="text-white">
            Edit Email Template: {template?.template_name}
          </DialogTitle>
          <DialogDescription className="text-gray-300">
            Modify email template settings and send test emails
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="template_name" className="text-slate-300">Template Name</Label>
            <Input
              id="template_name"
              value={formData.template_name}
              onChange={(e) => setFormData({ ...formData, template_name: e.target.value })}
              className="bg-slate-700 border-slate-600 text-white"
            />
          </div>

          <div>
            <Label htmlFor="subject_line" className="text-slate-300">Subject Line</Label>
            <Input
              id="subject_line"
              value={formData.subject_line}
              onChange={(e) => setFormData({ ...formData, subject_line: e.target.value })}
              className="bg-slate-700 border-slate-600 text-white"
              placeholder="{{userName}}, {{companyName}} - Use placeholders"
            />
          </div>

          <div>
            <Label htmlFor="body_content" className="text-slate-300">Body Content</Label>
            <Textarea
              id="body_content"
              value={formData.body_content}
              onChange={(e) => setFormData({ ...formData, body_content: e.target.value })}
              className="bg-slate-700 border-slate-600 text-white min-h-[200px]"
              placeholder="Email body content with HTML support..."
            />
          </div>

          <div>
            <Label htmlFor="status" className="text-slate-300">Status</Label>
            <Select value={formData.status} onValueChange={(value: 'active' | 'draft' | 'inactive') => setFormData({ ...formData, status: value })}>
              <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-slate-700 border-slate-600">
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="border-t border-slate-600 pt-4">
            <h3 className="text-white font-medium mb-2">Test Email</h3>
            <div className="flex gap-2">
              <Input
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="Enter test email address"
                className="bg-slate-700 border-slate-600 text-white"
                type="email"
              />
              <Button
                onClick={handleSendTest}
                disabled={!testEmail || sendTestEmail.isPending}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Send className="w-4 h-4 mr-2" />
                Send Test
              </Button>
            </div>
          </div>

          <div className="text-xs text-slate-400 bg-slate-700/50 p-3 rounded">
            <strong>Available Placeholders:</strong><br />
            {`{{userName}}, {{userEmail}}, {{companyName}}, {{resetLink}}, {{confirmLink}}`}
          </div>
        </div>

        <DialogFooter className="flex justify-between">
          <Button
            onClick={handleReset}
            variant="outline"
            className="border-slate-600 text-slate-300"
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset
          </Button>
          <div className="flex gap-2">
            <Button
              onClick={onClose}
              variant="outline"
              className="border-slate-600 text-slate-300"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={updateTemplate.isPending}
              className="bg-green-600 hover:bg-green-700"
            >
              <Save className="w-4 h-4 mr-2" />
              Save Changes
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EmailTemplateModal;