
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { X } from 'lucide-react';

interface AddClientFormProps {
  onClose: () => void;
  onSuccess: () => void;
}

const AddClientForm = ({ onClose, onSuccess }: AddClientFormProps) => {
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    wordpress_url: '',
    wordpress_username: '',
    wordpress_password: '',
    plan: 'free' as 'free' | 'premium',
    company: '',
    audience_aspirations: '',
    audience_challenges: '' as string
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Convert audience challenges to array if it's a string
      const audienceChallengesArray = formData.audience_challenges
        ? formData.audience_challenges.split(',').map(item => item.trim()).filter(item => item.length > 0)
        : [];

      const customerData = {
        user_id: user.id,
        full_name: formData.full_name,
        email: formData.email,
        wordpress_url: formData.wordpress_url,
        wordpress_username: formData.wordpress_username,
        wordpress_password: formData.wordpress_password,
        plan: formData.plan,
        company: formData.company,
        audience_aspirations: formData.audience_aspirations,
        audience_challenges: audienceChallengesArray,
        automation_status: 'active',
        auto_enhance: false
      };

      const { error } = await supabase
        .from('customers')
        .insert([customerData]);

      if (error) throw error;

      toast({
        title: "Customer Added Successfully!",
        description: `${formData.full_name} has been added to the system.`,
      });

      onSuccess();
    } catch (error: any) {
      toast({
        title: "Error Adding Customer",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-6 z-50">
      <Card className="bg-white/5 backdrop-blur-md border-white/10 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-white">Add New Customer</CardTitle>
            <CardDescription className="text-gray-300">
              Create a new customer account with subscription settings
            </CardDescription>
          </div>
          <Button
            onClick={onClose}
            variant="ghost"
            size="sm"
            className="text-gray-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </Button>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-white">Basic Information</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="full_name" className="text-white">Full Name *</Label>
                  <Input
                    id="full_name"
                    value={formData.full_name}
                    onChange={(e) => handleInputChange('full_name', e.target.value)}
                    className="bg-white/10 border-white/20 text-white"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="email" className="text-white">Email Address *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className="bg-white/10 border-white/20 text-white"
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="company" className="text-white">Company</Label>
                <Input
                  id="company"
                  value={formData.company}
                  onChange={(e) => handleInputChange('company', e.target.value)}
                  className="bg-white/10 border-white/20 text-white"
                />
              </div>
            </div>

            {/* WordPress Configuration */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-white">WordPress Configuration</h3>
              
              <div>
                <Label htmlFor="wordpress_url" className="text-white">WordPress Site URL</Label>
                <Input
                  id="wordpress_url"
                  value={formData.wordpress_url}
                  onChange={(e) => handleInputChange('wordpress_url', e.target.value)}
                  className="bg-white/10 border-white/20 text-white"
                  placeholder="https://customer-website.com"
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="wordpress_username" className="text-white">WordPress Username</Label>
                  <Input
                    id="wordpress_username"
                    value={formData.wordpress_username}
                    onChange={(e) => handleInputChange('wordpress_username', e.target.value)}
                    className="bg-white/10 border-white/20 text-white"
                  />
                </div>
                <div>
                  <Label htmlFor="wordpress_password" className="text-white">WordPress Password</Label>
                  <Input
                    id="wordpress_password"
                    type="password"
                    value={formData.wordpress_password}
                    onChange={(e) => handleInputChange('wordpress_password', e.target.value)}
                    className="bg-white/10 border-white/20 text-white"
                  />
                </div>
              </div>
            </div>

            {/* Subscription Plan */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-white">Subscription Plan</h3>
              
              <div>
                <Label htmlFor="plan" className="text-white">Plan Tier</Label>
                <Select onValueChange={(value) => handleInputChange('plan', value)} defaultValue="free">
                  <SelectTrigger className="bg-white/10 border-white/20 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="free">Free Plan</SelectItem>
                    <SelectItem value="premium">Premium Plan</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Content Preferences */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-white">Content Preferences</h3>
              
              <div>
                <Label htmlFor="audience_aspirations" className="text-white">Audience Aspirations</Label>
                <Textarea
                  id="audience_aspirations"
                  value={formData.audience_aspirations}
                  onChange={(e) => handleInputChange('audience_aspirations', e.target.value)}
                  className="bg-white/10 border-white/20 text-white"
                  placeholder="What does your audience aspire to achieve?"
                  rows={3}
                />
              </div>
              
              <div>
                <Label htmlFor="audience_challenges" className="text-white">Audience Challenges</Label>
                <Textarea
                  id="audience_challenges"
                  value={formData.audience_challenges}
                  onChange={(e) => handleInputChange('audience_challenges', e.target.value)}
                  className="bg-white/10 border-white/20 text-white"
                  placeholder="What challenges does your audience face? (comma-separated)"
                  rows={3}
                />
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end space-x-4 pt-6 border-t border-white/10">
              <Button
                type="button"
                onClick={onClose}
                variant="outline"
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600"
              >
                {isSubmitting ? "Adding Customer..." : "Add Customer"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default AddClientForm;
