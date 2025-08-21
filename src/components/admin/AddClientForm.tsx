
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
    name: '',
    email: '',
    wordpress_url: '',
    wordpress_api_key: '',
    wordpress_username: '',
    plan_tier: 'Starter',
    scan_frequency: 'Every 6 hours',
    tone: 'professional',
    content_length: 'medium',
    language_level: 'intermediate',
    cta_text: '',
    cta_link: '',
    disallowed_topics: ''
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
      // Convert disallowed topics to array
      const disallowedTopicsArray = formData.disallowed_topics
        .split(',')
        .map(topic => topic.trim())
        .filter(topic => topic.length > 0);

      // Set monthly article limit based on plan
      const planLimits = {
        'Starter': 4,
        'Basic': 10,
        'Pro': 30,
        'Scale': 60
      };

      // Set scan frequency based on plan
      const scanFrequencies = {
        'Starter': 'Daily',
        'Basic': 'Daily',
        'Pro': 'Every 6 hours',
        'Scale': 'Real-time'
      };

      // Create strategy settings object with all the client-specific data
      const strategySettings = {
        plan_tier: formData.plan_tier,
        monthly_article_limit: planLimits[formData.plan_tier as keyof typeof planLimits],
        scan_frequency: scanFrequencies[formData.plan_tier as keyof typeof scanFrequencies],
        tone: formData.tone,
        language_level: formData.language_level,
        content_length: formData.content_length,
        cta_text: formData.cta_text,
        cta_link: formData.cta_link,
        disallowed_topics: disallowedTopicsArray,
        status: 'active'
      };

      // Insert into customers table instead of clients
      const { error } = await supabase
        .from('customers')
        .insert([{
          user_id: crypto.randomUUID(), // Generate a placeholder user_id
          email: formData.email,
          full_name: formData.name,
          wordpress_url: formData.wordpress_url,
          wordpress_username: formData.wordpress_username,
          wordpress_password: formData.wordpress_api_key, // Store API key as password for now
          strategy_settings: strategySettings,
          automation_status: 'active'
        }]);

      if (error) throw error;

      toast({
        title: "Client Added Successfully!",
        description: `${formData.name} has been added to the system.`,
      });

      onSuccess();
    } catch (error: any) {
      toast({
        title: "Error Adding Client",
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
            <CardTitle className="text-white">Add New Client</CardTitle>
            <CardDescription className="text-gray-300">
              Create a new client account with subscription settings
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
                  <Label htmlFor="name" className="text-white">Client Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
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
            </div>

            {/* WordPress Configuration */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-white">WordPress Configuration</h3>
              
              <div>
                <Label htmlFor="wordpress_url" className="text-white">WordPress Site URL *</Label>
                <Input
                  id="wordpress_url"
                  value={formData.wordpress_url}
                  onChange={(e) => handleInputChange('wordpress_url', e.target.value)}
                  className="bg-white/10 border-white/20 text-white"
                  placeholder="https://client-website.com"
                  required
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
                  <Label htmlFor="wordpress_api_key" className="text-white">WordPress API Key *</Label>
                  <Input
                    id="wordpress_api_key"
                    type="password"
                    value={formData.wordpress_api_key}
                    onChange={(e) => handleInputChange('wordpress_api_key', e.target.value)}
                    className="bg-white/10 border-white/20 text-white"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Subscription Plan */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-white">Subscription Plan</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="plan_tier" className="text-white">Plan Tier</Label>
                  <Select onValueChange={(value) => handleInputChange('plan_tier', value)} defaultValue="Starter">
                    <SelectTrigger className="bg-white/10 border-white/20 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Starter">Starter - $49/mo (4 articles, Daily scan)</SelectItem>
                      <SelectItem value="Basic">Basic - $59/mo (10 articles, Daily scan)</SelectItem>
                      <SelectItem value="Pro">Pro - $69/mo (30 articles, Every 6 hours)</SelectItem>
                      <SelectItem value="Scale">Scale - $99/mo (60 articles, Real-time scan)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="scan_frequency" className="text-white">Scan Frequency</Label>
                  <Select onValueChange={(value) => handleInputChange('scan_frequency', value)} defaultValue="Every 6 hours">
                    <SelectTrigger className="bg-white/10 border-white/20 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Real-time">Real-time</SelectItem>
                      <SelectItem value="Every 30 minutes">Every 30 minutes</SelectItem>
                      <SelectItem value="Every hour">Every hour</SelectItem>
                      <SelectItem value="Every 6 hours">Every 6 hours</SelectItem>
                      <SelectItem value="Every 12 hours">Every 12 hours</SelectItem>
                      <SelectItem value="Daily">Daily</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Content Preferences */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-white">Content Preferences</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="tone" className="text-white">Content Tone</Label>
                  <Select onValueChange={(value) => handleInputChange('tone', value)} defaultValue="professional">
                    <SelectTrigger className="bg-white/10 border-white/20 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="professional">Professional</SelectItem>
                      <SelectItem value="casual">Casual</SelectItem>
                      <SelectItem value="friendly">Friendly</SelectItem>
                      <SelectItem value="authoritative">Authoritative</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="content_length" className="text-white">Content Length</Label>
                  <Select onValueChange={(value) => handleInputChange('content_length', value)} defaultValue="medium">
                    <SelectTrigger className="bg-white/10 border-white/20 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="short">Short (400-600 words)</SelectItem>
                      <SelectItem value="medium">Medium (600-1000 words)</SelectItem>
                      <SelectItem value="long">Long (1000+ words)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="language_level" className="text-white">Language Level</Label>
                  <Select onValueChange={(value) => handleInputChange('language_level', value)} defaultValue="intermediate">
                    <SelectTrigger className="bg-white/10 border-white/20 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="beginner">Beginner</SelectItem>
                      <SelectItem value="intermediate">Intermediate</SelectItem>
                      <SelectItem value="advanced">Advanced</SelectItem>
                      <SelectItem value="expert">Expert</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="cta_text" className="text-white">Call-to-Action Text</Label>
                  <Input
                    id="cta_text"
                    value={formData.cta_text}
                    onChange={(e) => handleInputChange('cta_text', e.target.value)}
                    className="bg-white/10 border-white/20 text-white"
                    placeholder="Contact us for more info..."
                  />
                </div>
                <div>
                  <Label htmlFor="cta_link" className="text-white">Call-to-Action Link</Label>
                  <Input
                    id="cta_link"
                    value={formData.cta_link}
                    onChange={(e) => handleInputChange('cta_link', e.target.value)}
                    className="bg-white/10 border-white/20 text-white"
                    placeholder="https://contact-page.com"
                  />
                </div>
              </div>
              
              <div>
                <Label htmlFor="disallowed_topics" className="text-white">Disallowed Topics</Label>
                <Textarea
                  id="disallowed_topics"
                  value={formData.disallowed_topics}
                  onChange={(e) => handleInputChange('disallowed_topics', e.target.value)}
                  className="bg-white/10 border-white/20 text-white"
                  placeholder="politics, religion, controversial topics (comma-separated)"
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
                {isSubmitting ? "Adding Client..." : "Add Client"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default AddClientForm;
