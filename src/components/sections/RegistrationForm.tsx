
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import PhoneInput from '@/components/PhoneInput';

const RegistrationForm = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    company: '',
    industry: '',
    websiteUrl: '',
    wpSiteUrl: '',
    wpUsername: '',
    wpPassword: '',
    blogCategory: '',
    publishingMode: 'automatic'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const validateForm = () => {
    const requiredFields = ['fullName', 'email', 'phone', 'industry', 'wpSiteUrl', 'wpUsername', 'wpPassword'];
    const missingFields = requiredFields.filter(field => !formData[field].trim());
    
    if (missingFields.length > 0) {
      toast({
        title: "Missing Required Fields",
        description: "Please fill in all required fields marked with *",
        variant: "destructive"
      });
      return false;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address",
        variant: "destructive"
      });
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      // Simulate API call - replace with actual submission logic
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast({
        title: "Registration Successful! 🎉",
        description: "Welcome to MagazineCraft! We'll be in touch soon to set up your authority building journey.",
      });

      // Reset form after successful submission
      setFormData({
        fullName: '',
        email: '',
        phone: '',
        company: '',
        industry: '',
        websiteUrl: '',
        wpSiteUrl: '',
        wpUsername: '',
        wpPassword: '',
        blogCategory: '',
        publishingMode: 'automatic'
      });

    } catch (error) {
      toast({
        title: "Registration Failed",
        description: "Something went wrong. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="py-20">
      <div className="container mx-auto px-6">
        <div className="max-w-2xl mx-auto">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader className="text-center">
              <CardTitle className="text-3xl font-bold text-white mb-2">
                Start Your <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">Authority Journey</span>
              </CardTitle>
              <CardDescription className="text-gray-300 text-lg">
                Get started with MagazineCraft by Social Ninja today
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Personal Details */}
                <div>
                  <h3 className="text-xl font-semibold text-white mb-4">Personal Details</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="fullName" className="text-white">Full Name *</Label>
                      <Input
                        id="fullName"
                        value={formData.fullName}
                        onChange={(e) => handleInputChange('fullName', e.target.value)}
                        className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                        placeholder="Enter your full name"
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
                        className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                        placeholder="Enter your email"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="phone" className="text-white">Phone Number *</Label>
                      <PhoneInput
                        value={formData.phone}
                        onChange={(value) => handleInputChange('phone', value)}
                        className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                        placeholder="Enter your phone number"
                      />
                    </div>
                    <div>
                      <Label htmlFor="company" className="text-white">Company Name</Label>
                      <Input
                        id="company"
                        value={formData.company}
                        onChange={(e) => handleInputChange('company', e.target.value)}
                        className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                        placeholder="Your company name"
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
                        value={formData.websiteUrl}
                        onChange={(e) => handleInputChange('websiteUrl', e.target.value)}
                        className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                        placeholder="https://yourwebsite.com"
                      />
                    </div>
                  </div>
                </div>

                <Separator className="bg-white/20" />

                {/* WordPress Integration */}
                <div>
                  <h3 className="text-xl font-semibold text-white mb-4">WordPress Integration Details</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="wpSiteUrl" className="text-white">WordPress Site URL *</Label>
                      <Input
                        id="wpSiteUrl"
                        value={formData.wpSiteUrl}
                        onChange={(e) => handleInputChange('wpSiteUrl', e.target.value)}
                        className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                        placeholder="https://yourblog.com"
                        required
                      />
                      <p className="text-xs text-gray-400 mt-1">Where blog will be published</p>
                    </div>
                    <div>
                      <Label htmlFor="wpUsername" className="text-white">WordPress Admin Username *</Label>
                      <Input
                        id="wpUsername"
                        value={formData.wpUsername}
                        onChange={(e) => handleInputChange('wpUsername', e.target.value)}
                        className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                        placeholder="WordPress username"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="wpPassword" className="text-white">WordPress Admin Password *</Label>
                      <Input
                        id="wpPassword"
                        type="password"
                        value={formData.wpPassword}
                        onChange={(e) => handleInputChange('wpPassword', e.target.value)}
                        className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                        placeholder="WordPress password"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="blogCategory" className="text-white">Preferred Blog Category</Label>
                      <Select onValueChange={(value) => handleInputChange('blogCategory', value)}>
                        <SelectTrigger className="bg-white/10 border-white/20 text-white">
                          <SelectValue placeholder="Select category" />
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
                  </div>
                  
                  <div className="mt-4">
                    <Label className="text-white">Publishing Mode</Label>
                    <div className="flex space-x-6 mt-2">
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                          id="automatic"
                          name="publishingMode"
                          value="automatic"
                          checked={formData.publishingMode === 'automatic'}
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
                          checked={formData.publishingMode === 'manual'}
                          onChange={(e) => handleInputChange('publishingMode', e.target.value)}
                          className="text-blue-500"
                        />
                        <Label htmlFor="manual" className="text-white">Manual Review</Label>
                      </div>
                    </div>
                  </div>
                </div>

                <Button 
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold py-3 text-lg disabled:opacity-50"
                >
                  {isSubmitting ? "Processing..." : "Start Building Authority Now"}
                </Button>
                
                <p className="text-center text-gray-400 text-sm">
                  No credit card required • Free setup consultation included
                </p>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
};

export default RegistrationForm;
