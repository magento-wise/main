import { useState } from 'react';
import { Check, Youtube, Brain, FileText, TrendingUp, Star, Zap, Target, Shield, Rocket, Globe, Bot } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import AuthButton from '@/components/AuthButton';
import PhoneInput from '@/components/PhoneInput';

const Index = () => {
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

  const benefits = [
    "Zero manual work - fully automated content pipeline",
    "Latest industry insights from leading YouTube channels",
    "Published directly to your website's blog section",
    "Boost SEO rankings & ChatGPT/AI search visibility"
  ];

  const features = [
    {
      icon: Globe,
      title: "Direct Blog Publishing",
      description: "Seamlessly integrates with WordPress blog"
    },
    {
      icon: TrendingUp,
      title: "Search Engine Domination",
      description: "Boosts SEO rankings and ChatGPT visibility"
    },
    {
      icon: Zap,
      title: "Latest Industry Intelligence",
      description: "Always presenting cutting-edge insights"
    },
    {
      icon: Target,
      title: "Zero-Effort Authority Building",
      description: "Become the go-to expert automatically"
    },
    {
      icon: Bot,
      title: "AI Content Engine",
      description: "Advanced ML with plagiarism-free generation"
    },
    {
      icon: Shield,
      title: "Brand Integration",
      description: "Matches your website design perfectly"
    }
  ];

  const examples = [
    {
      name: "Social Ninja Blog",
      url: "social-ninja.co",
      description: "Our blog runs itself 🙂",
      category: "Multi-industry"
    },
    {
      name: "NASDAQ Stock Magazine",
      url: "tradetrend.club",
      description: "Financial authority portal",
      category: "Finance"
    },
    {
      name: "AI & Automation Hub",
      url: "aibiz.tech",
      description: "Industry knowledge base",
      category: "Technology"
    }
  ];

  const testimonials = [
    {
      name: "Yigal Sport",
      text: "Organic search rankings improved dramatically. We rank #2 for main keywords and increased organic traffic after just a few months.",
      stars: 5
    },
    {
      name: "Business Owner",
      text: "Saved over 60 hours monthly and grew our mailing list by 400%. Established ourselves as industry thought leaders.",
      stars: 5
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20 backdrop-blur-3xl"></div>
        <div className="relative container mx-auto px-6 py-20">
          {/* Add Auth Button to Header */}
          <div className="flex justify-end mb-6">
            <AuthButton />
          </div>
          
          <div className="text-center max-w-5xl mx-auto">
            <Badge className="mb-6 bg-green-500/20 text-green-400 border-green-500/30 px-4 py-2 text-lg font-semibold animate-pulse">
              ✨ NO CREDIT CARD REQUIRED
            </Badge>
            
            {/* Demo Access Button */}
            <div className="mb-6">
              <a href="/dashboard">
                <Button className="bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white font-semibold px-6 py-3 text-lg mb-4">
                  🎯 View Demo Dashboard
                </Button>
              </a>
              <p className="text-sm text-gray-400">See the admin interface in action</p>
            </div>

            <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
              <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                Dominate Search Results
              </span>
              <br />
              & Build Authority with{' '}
              <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                AI-Powered Content
              </span>
            </h1>
            
            <p className="text-xl md:text-2xl text-gray-300 mb-8 max-w-4xl mx-auto leading-relaxed">
              Automatically publish expert content to your blog, boost SEO rankings, and become the go-to authority - even in ChatGPT results
            </p>

            {/* Animated Process Flow */}
            <div className="mb-12">
              <div className="flex flex-col md:flex-row items-center justify-center space-y-4 md:space-y-0 md:space-x-6 mb-6">
                <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-md rounded-full px-6 py-3 border border-white/20">
                  <Youtube className="w-6 h-6 text-red-400" />
                  <span className="text-white font-medium">YouTube</span>
                </div>
                <div className="hidden md:block text-white text-2xl">→</div>
                <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-md rounded-full px-6 py-3 border border-white/20">
                  <Brain className="w-6 h-6 text-purple-400" />
                  <span className="text-white font-medium">AI Analysis</span>
                </div>
                <div className="hidden md:block text-white text-2xl">→</div>
                <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-md rounded-full px-6 py-3 border border-white/20">
                  <FileText className="w-6 h-6 text-blue-400" />
                  <span className="text-white font-medium">Content Creation</span>
                </div>
                <div className="hidden md:block text-white text-2xl">→</div>
                <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-md rounded-full px-6 py-3 border border-white/20">
                  <Globe className="w-6 h-6 text-green-400" />
                  <span className="text-white font-medium">WordPress Blog</span>
                </div>
                <div className="hidden md:block text-white text-2xl">→</div>
                <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-md rounded-full px-6 py-3 border border-white/20">
                  <TrendingUp className="w-6 h-6 text-yellow-400" />
                  <span className="text-white font-medium">Search Domination</span>
                </div>
              </div>
              <p className="text-lg text-green-400 font-semibold">💡 100% Automated - Your Blog Updates Itself</p>
            </div>

            {/* Key Benefits */}
            <div className="grid md:grid-cols-2 gap-4 max-w-4xl mx-auto mb-12">
              {benefits.map((benefit, index) => (
                <div key={index} className="flex items-center space-x-3 bg-white/5 backdrop-blur-md rounded-lg p-4 border border-white/10">
                  <Check className="w-6 h-6 text-green-400 flex-shrink-0" />
                  <span className="text-white text-left">{benefit}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-black/20">
        <div className="container mx-auto px-6">
          <h2 className="text-4xl md:text-5xl font-bold text-center text-white mb-16">
            Powerful Features That <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">Drive Results</span>
          </h2>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-all duration-300 hover:scale-105">
                <CardHeader>
                  <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center mb-4">
                    <feature.icon className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle className="text-white text-xl">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-gray-300 text-base">{feature.description}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Live Examples Section */}
      <section className="py-20">
        <div className="container mx-auto px-6">
          <h2 className="text-4xl md:text-5xl font-bold text-center text-white mb-16">
            Live Examples in <span className="bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">Action</span>
          </h2>
          
          <div className="grid md:grid-cols-3 gap-8">
            {examples.map((example, index) => (
              <Card key={index} className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-all duration-300 hover:scale-105">
                <CardHeader>
                  <CardTitle className="text-white text-xl">{example.name}</CardTitle>
                  <CardDescription className="text-blue-400 font-medium">{example.url}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-300 mb-2">{example.description}</p>
                  <Badge variant="outline" className="text-purple-400 border-purple-400/30">{example.category}</Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-20 bg-black/20">
        <div className="container mx-auto px-6">
          <h2 className="text-4xl md:text-5xl font-bold text-center text-white mb-16">
            What Our <span className="bg-gradient-to-r from-yellow-400 to-orange-400 bg-clip-text text-transparent">Clients Say</span>
          </h2>
          
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {testimonials.map((testimonial, index) => (
              <Card key={index} className="bg-white/5 backdrop-blur-md border-white/10">
                <CardHeader>
                  <div className="flex items-center space-x-1 mb-2">
                    {[...Array(testimonial.stars)].map((_, i) => (
                      <Star key={i} className="w-5 h-5 text-yellow-400 fill-current" />
                    ))}
                  </div>
                  <CardTitle className="text-white text-lg">{testimonial.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-300 italic">"{testimonial.text}"</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Registration Form Section */}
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

      {/* Footer */}
      <footer className="py-12 bg-black/40">
        <div className="container mx-auto px-6 text-center">
          <h3 className="text-2xl font-bold text-white mb-2">MagazineCraft by Social Ninja</h3>
          <p className="text-gray-400">Building authority through AI-powered content automation</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
