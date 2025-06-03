
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { CheckCircle, ArrowRight, Youtube, User, Settings, AlertTriangle, Lock } from 'lucide-react';
import PhoneInput from '@/components/PhoneInput';
import { Alert, AlertDescription } from '@/components/ui/alert';

const Setup = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [setupData, setSetupData] = useState({
    phone: '',
    company: '',
    industry: '',
    websiteUrl: '',
    wpSiteUrl: '',
    wpUsername: '',
    wpPassword: '',
    blogCategory: '',
    publishingMode: 'automatic',
    youtubeApiKey: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  const handleInputChange = (field: string, value: string) => {
    setSetupData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const validateStep = (step: number) => {
    switch (step) {
      case 1:
        return setupData.phone && setupData.industry;
      case 2:
        return setupData.wpSiteUrl && setupData.wpUsername && setupData.wpPassword;
      case 3:
        return setupData.youtubeApiKey;
      default:
        return true;
    }
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => prev + 1);
    } else {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields before continuing.",
        variant: "destructive"
      });
    }
  };

  const handleComplete = async () => {
    setIsSubmitting(true);

    try {
      if (!user) {
        throw new Error('User not authenticated');
      }

      console.log('Attempting to complete setup for user:', user.id);

      // First, check if customer record exists
      const { data: existingCustomer, error: checkError } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (checkError) {
        console.error('Error checking existing customer:', checkError);
        throw checkError;
      }

      console.log('Existing customer found:', existingCustomer);

      let customerData;

      if (existingCustomer) {
        // Update existing customer
        const { data, error } = await supabase
          .from('customers')
          .update({
            company: setupData.company,
            wordpress_url: setupData.wpSiteUrl,
            wordpress_username: setupData.wpUsername,
            wordpress_password: setupData.wpPassword, // TODO: Encrypt before storing
            wordpress_default_category: setupData.blogCategory || 'blog',
            publishing_mode: setupData.publishingMode as 'automatic' | 'manual',
            automation_status: 'active',
            youtube_api_key: setupData.youtubeApiKey,
            updated_at: new Date().toISOString()
          })
          .eq('user_id', user.id)
          .select()
          .single();

        if (error) throw error;
        customerData = data;
      } else {
        // Create new customer record
        console.log('Creating new customer record');
        const { data, error } = await supabase
          .from('customers')
          .insert({
            user_id: user.id,
            email: user.email || '',
            full_name: user.user_metadata?.full_name || user.email || '',
            company: setupData.company,
            wordpress_url: setupData.wpSiteUrl,
            wordpress_username: setupData.wpUsername,
            wordpress_password: setupData.wpPassword, // TODO: Encrypt before storing
            wordpress_default_category: setupData.blogCategory || 'blog',
            publishing_mode: setupData.publishingMode as 'automatic' | 'manual',
            automation_status: 'active',
            youtube_api_key: setupData.youtubeApiKey
          })
          .select()
          .single();

        if (error) throw error;
        customerData = data;
      }

      console.log('Customer data updated/created:', customerData);

      toast({
        title: "Setup Complete! 🎉",
        description: "Your account is now configured. Welcome to MagazineCraft!",
      });

      // Redirect to customer dashboard
      navigate('/customer-dashboard');

    } catch (error: any) {
      console.error('Setup error:', error);
      toast({
        title: "Setup Failed",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const steps = [
    { 
      number: 1, 
      title: "Personal Info", 
      description: "Tell us about yourself and your business",
      icon: User,
      details: "We'll collect your contact information, company details, and industry to personalize your experience."
    },
    { 
      number: 2, 
      title: "WordPress Setup", 
      description: "Connect your WordPress site for publishing",
      icon: Settings,
      details: "⚠️ ONE-TIME SETUP: Link your WordPress blog where articles will be published. This connection cannot be changed later."
    },
    { 
      number: 3, 
      title: "YouTube Integration", 
      description: "Add YouTube API key to fetch channel data",
      icon: Youtube,
      details: "Connect to YouTube API to get real channel names, subscriber counts, and video information for better content generation."
    }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 py-12">
      <div className="container mx-auto px-6">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">
              Welcome to <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">MagazineCraft</span>
            </h1>
            <p className="text-gray-300">Let's set up your account to start building authority</p>
          </div>

          {/* Progress Steps */}
          <div className="flex justify-center mb-8">
            <div className="flex items-center space-x-4">
              {steps.map((step, index) => (
                <div key={step.number} className="flex items-center">
                  <div className={`flex items-center justify-center w-12 h-12 rounded-full border-2 ${
                    currentStep >= step.number 
                      ? 'bg-blue-500 border-blue-500 text-white' 
                      : 'border-gray-400 text-gray-400'
                  }`}>
                    {currentStep > step.number ? (
                      <CheckCircle className="w-6 h-6" />
                    ) : (
                      <step.icon className="w-5 h-5" />
                    )}
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`w-16 h-0.5 mx-3 ${
                      currentStep > step.number ? 'bg-blue-500' : 'bg-gray-400'
                    }`} />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Step Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            {steps.map((step) => (
              <Card key={step.number} className={`bg-white/5 backdrop-blur-md border-white/10 ${
                currentStep === step.number ? 'ring-2 ring-blue-500' : ''
              }`}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-white text-sm flex items-center">
                    <step.icon className="w-4 h-4 mr-2" />
                    {step.title}
                    {step.number === 2 && <Lock className="w-3 h-3 ml-2 text-yellow-400" />}
                  </CardTitle>
                  <CardDescription className="text-gray-300 text-xs">
                    {step.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-gray-400 text-xs">{step.details}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Setup Card */}
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-bold text-white flex items-center justify-center">
                {React.createElement(steps[currentStep - 1].icon, { className: "w-6 h-6 mr-2" })}
                {steps[currentStep - 1].title}
                {currentStep === 2 && <Lock className="w-5 h-5 ml-2 text-yellow-400" />}
              </CardTitle>
              <CardDescription className="text-gray-300">
                {steps[currentStep - 1].description}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {/* Step 1: Personal Info */}
              {currentStep === 1 && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="phone" className="text-white">Phone Number *</Label>
                    <PhoneInput
                      value={setupData.phone}
                      onChange={(value) => handleInputChange('phone', value)}
                      className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                      placeholder="Enter your phone number"
                    />
                  </div>
                  <div>
                    <Label htmlFor="company" className="text-white">Company Name</Label>
                    <Input
                      id="company"
                      value={setupData.company}
                      onChange={(e) => handleInputChange('company', e.target.value)}
                      className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                      placeholder="Your company name (optional)"
                    />
                  </div>
                  <div>
                    <Label htmlFor="industry" className="text-white">Industry/Business Field *</Label>
                    <Select onValueChange={(value) => handleInputChange('industry', value)}>
                      <SelectTrigger className="bg-white/10 border-white/20 text-white">
                        <SelectValue placeholder="Select your industry" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="technology">Technology</SelectItem>
                        <SelectItem value="finance">Finance</SelectItem>
                        <SelectItem value="healthcare">Healthcare</SelectItem>
                        <SelectItem value="education">Education</SelectItem>
                        <SelectItem value="retail">Retail</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="websiteUrl" className="text-white">Existing Website URL</Label>
                    <Input
                      id="websiteUrl"
                      value={setupData.websiteUrl}
                      onChange={(e) => handleInputChange('websiteUrl', e.target.value)}
                      className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                      placeholder="https://yourwebsite.com (optional)"
                    />
                  </div>
                </div>
              )}

              {/* Step 2: WordPress Setup */}
              {currentStep === 2 && (
                <div className="space-y-4">
                  {/* One-time setup warning */}
                  <Alert className="bg-yellow-500/10 border-yellow-500/20">
                    <AlertTriangle className="h-4 w-4 text-yellow-400" />
                    <AlertDescription className="text-yellow-300">
                      <div className="font-semibold">🔒 One-Time WordPress Setup</div>
                      <div className="text-sm mt-1">
                        <strong>Important:</strong> Once you connect your WordPress site, this connection cannot be changed or modified. 
                        Choose carefully as this is a permanent decision for your account.
                      </div>
                    </AlertDescription>
                  </Alert>

                  <div>
                    <Label htmlFor="wpSiteUrl" className="text-white">WordPress Site URL *</Label>
                    <Input
                      id="wpSiteUrl"
                      value={setupData.wpSiteUrl}
                      onChange={(e) => handleInputChange('wpSiteUrl', e.target.value)}
                      className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                      placeholder="https://yourblog.com"
                    />
                    <p className="text-xs text-gray-400 mt-1">Where your blog content will be published</p>
                  </div>
                  <div>
                    <Label htmlFor="wpUsername" className="text-white">WordPress Admin Username *</Label>
                    <Input
                      id="wpUsername"
                      value={setupData.wpUsername}
                      onChange={(e) => handleInputChange('wpUsername', e.target.value)}
                      className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                      placeholder="WordPress admin username"
                    />
                  </div>
                  <div>
                    <Label htmlFor="wpPassword" className="text-white">WordPress Admin Password *</Label>
                    <Input
                      id="wpPassword"
                      type="password"
                      value={setupData.wpPassword}
                      onChange={(e) => handleInputChange('wpPassword', e.target.value)}
                      className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                      placeholder="WordPress admin password"
                    />
                  </div>
                  <div>
                    <Label htmlFor="blogCategory" className="text-white">Preferred Blog Category</Label>
                    <Select onValueChange={(value) => handleInputChange('blogCategory', value)}>
                      <SelectTrigger className="bg-white/10 border-white/20 text-white">
                        <SelectValue placeholder="Select category (optional)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="general">General</SelectItem>
                        <SelectItem value="news">News</SelectItem>
                        <SelectItem value="insights">Insights</SelectItem>
                        <SelectItem value="tutorials">Tutorials</SelectItem>
                        <SelectItem value="analysis">Analysis</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label className="text-white">Publishing Mode</Label>
                    <div className="flex space-x-6 mt-2">
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                          id="automatic"
                          name="publishingMode"
                          value="automatic"
                          checked={setupData.publishingMode === 'automatic'}
                          onChange={(e) => handleInputChange('publishingMode', e.target.value)}
                          className="text-blue-500"
                        />
                        <Label htmlFor="automatic" className="text-white">Automatic Publishing</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                          id="manual"
                          name="publishingMode"
                          value="manual"
                          checked={setupData.publishingMode === 'manual'}
                          onChange={(e) => handleInputChange('publishingMode', e.target.value)}
                          className="text-blue-500"
                        />
                        <Label htmlFor="manual" className="text-white">Manual Review</Label>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 3: YouTube Integration */}
              {currentStep === 3 && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="youtubeApiKey" className="text-white">YouTube Data API Key *</Label>
                    <Input
                      id="youtubeApiKey"
                      type="password"
                      value={setupData.youtubeApiKey}
                      onChange={(e) => handleInputChange('youtubeApiKey', e.target.value)}
                      className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                      placeholder="Enter your YouTube Data API key"
                    />
                    <p className="text-xs text-gray-400 mt-1">
                      Required to fetch channel names, subscriber counts, and video data
                    </p>
                  </div>

                  <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                    <h4 className="text-blue-400 font-medium mb-2 flex items-center">
                      <Youtube className="w-4 h-4 mr-2" />
                      How to get your YouTube API Key
                    </h4>
                    <ol className="text-gray-300 text-sm space-y-1 list-decimal list-inside">
                      <li>Go to the Google Cloud Console</li>
                      <li>Create a new project or select an existing one</li>
                      <li>Enable the YouTube Data API v3</li>
                      <li>Create credentials (API Key)</li>
                      <li>Copy and paste the API key above</li>
                    </ol>
                    <a 
                      href="https://console.cloud.google.com/apis/dashboard" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:text-blue-300 text-sm underline mt-2 inline-block"
                    >
                      Open Google Cloud Console →
                    </a>
                  </div>

                  <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4 mt-6">
                    <h4 className="text-green-400 font-medium mb-2">🎉 You're almost done!</h4>
                    <p className="text-gray-300 text-sm">
                      After completing setup, you'll have access to your dashboard where you can add YouTube channels, 
                      monitor your content pipeline, and customize your preferences.
                    </p>
                  </div>
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex justify-between mt-8">
                <Button
                  onClick={() => setCurrentStep(prev => prev - 1)}
                  disabled={currentStep === 1}
                  variant="outline"
                  className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                >
                  Previous
                </Button>
                
                {currentStep < 3 ? (
                  <Button
                    onClick={handleNext}
                    className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold"
                  >
                    Next <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                ) : (
                  <Button
                    onClick={handleComplete}
                    disabled={isSubmitting}
                    className="bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white font-semibold"
                  >
                    {isSubmitting ? "Setting up..." : "Complete Setup"}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Setup;
