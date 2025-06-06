
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/AppSidebar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DollarSign, CreditCard, Calendar, Download, Settings, Crown, Zap, Sparkles, Check } from 'lucide-react';

const Billing = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  const subscriptionPlans = [
    {
      name: "Plus",
      monthlyPrice: 35,
      yearlyPrice: 28,
      yearlyTotal: 336,
      color: "from-blue-500 to-blue-600",
      icon: Crown,
      features: [
        "50 AI mins, 80 iStock",
        "60 sec Generative credits",
        "2 voice clones, 100GB storage",
        "1 user, unlimited exports"
      ],
      addOns: "1x boost, 60 sec generative"
    },
    {
      name: "Max",
      monthlyPrice: 60,
      yearlyPrice: 48,
      yearlyTotal: 576,
      color: "from-purple-500 to-purple-600",
      icon: Zap,
      popular: true,
      features: [
        "200 AI mins, 320 iStock",
        "60 sec Generative credits",
        "5 voice clones, 400GB storage",
        "1 user, unlimited exports"
      ],
      addOns: "1x boost, 60 sec generative"
    },
    {
      name: "Generative",
      monthlyPrice: 120,
      yearlyPrice: 96,
      yearlyTotal: 1152,
      color: "from-pink-500 to-pink-600",
      icon: Sparkles,
      features: [
        "200 AI mins, 320 iStock",
        "15 min Generative credits",
        "5 voice clones, 400GB storage",
        "1 user, unlimited exports"
      ],
      addOns: "1x boost, 15 min generative"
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
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AppSidebar />
        
        <div className="flex-1 flex flex-col">
          <header className="h-16 border-b border-white/10 bg-slate-900/50 backdrop-blur-md flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-white hover:bg-white/10" />
              <div>
                <h1 className="text-2xl font-bold text-white">Billing</h1>
                <p className="text-sm text-gray-300">Manage your subscription and billing</p>
              </div>
            </div>
          </header>

          <main className="flex-1 p-6">
            <div className="max-w-6xl mx-auto space-y-8">
              {/* Subscription Plans Section */}
              <Card className="bg-white/10 border-white/20">
                <CardHeader className="text-center">
                  <CardTitle className="text-white text-2xl mb-4">Choose Your Plan</CardTitle>
                  
                  {/* Monthly/Yearly Toggle */}
                  <div className="flex items-center justify-center gap-4 mb-6">
                    <Tabs value={billingCycle} onValueChange={(value) => setBillingCycle(value as 'monthly' | 'yearly')} className="w-fit">
                      <TabsList className="bg-gray-800 border border-gray-700">
                        <TabsTrigger value="monthly" className="data-[state=active]:bg-white data-[state=active]:text-gray-900">
                          Monthly
                        </TabsTrigger>
                        <TabsTrigger value="yearly" className="data-[state=active]:bg-white data-[state=active]:text-gray-900 flex items-center gap-2">
                          Yearly 
                          <Badge className="bg-purple-500 text-white text-xs">20% off</Badge>
                        </TabsTrigger>
                      </TabsList>
                    </Tabs>
                    
                    <div className="text-white/60 text-sm">
                      Have a coupon?
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {subscriptionPlans.map((plan) => {
                      const IconComponent = plan.icon;
                      const currentPrice = billingCycle === 'monthly' ? plan.monthlyPrice : plan.yearlyPrice;
                      
                      return (
                        <Card 
                          key={plan.name}
                          className={`relative bg-gray-900/50 border-gray-700 hover:border-gray-600 transition-all ${
                            plan.popular ? 'ring-2 ring-purple-500 scale-105' : ''
                          }`}
                        >
                          {plan.popular && (
                            <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-purple-500 text-white">
                              Most Popular
                            </Badge>
                          )}
                          
                          <CardHeader className="text-center">
                            <div className="flex items-center justify-center gap-2 mb-3">
                              <div className={`w-10 h-10 rounded-full bg-gradient-to-r ${plan.color} flex items-center justify-center`}>
                                <IconComponent className="w-5 h-5 text-white" />
                              </div>
                            </div>
                            
                            <CardTitle className={`text-2xl bg-gradient-to-r ${plan.color} bg-clip-text text-transparent`}>
                              {plan.name}
                            </CardTitle>
                            
                            <div className="mt-4">
                              <div className="text-3xl font-bold text-white">
                                ${currentPrice}
                                <span className="text-lg font-normal text-gray-400">/month</span>
                              </div>
                              {billingCycle === 'yearly' && (
                                <div className="text-sm text-gray-400 mt-1">
                                  Billed ${plan.yearlyTotal} yearly
                                </div>
                              )}
                            </div>
                          </CardHeader>
                          
                          <CardContent className="space-y-4">
                            {/* Add Ons */}
                            <div className="bg-gray-800/50 rounded-lg p-3">
                              <div className="text-sm text-gray-400 mb-1">ADD ONS</div>
                              <div className="text-white text-sm">{plan.addOns}</div>
                            </div>
                            
                            {/* Features List */}
                            <div className="space-y-3">
                              {plan.features.map((feature, index) => (
                                <div key={index} className="flex items-start gap-3">
                                  <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                                  <span className="text-gray-300 text-sm">{feature}</span>
                                </div>
                              ))}
                            </div>
                            
                            <Button 
                              className={`w-full bg-gradient-to-r ${plan.color} hover:opacity-90 text-white font-semibold py-3 mt-6`}
                            >
                              Get {plan.name}
                            </Button>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* Publishing Plan Management */}
              <Card className="bg-white/10 border-white/20">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-white">Publishing Plan</CardTitle>
                      <CardDescription className="text-gray-300">
                        Manage your monthly posting frequency and plan
                      </CardDescription>
                    </div>
                    <Settings className="h-5 w-5 text-gray-400" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-4 bg-white/5 rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-white font-medium">Current Publishing Plan</h3>
                      <Badge variant="secondary" className="bg-blue-500/20 text-blue-300">
                        Professional
                      </Badge>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-400">Posts per month</p>
                        <p className="text-xl font-bold text-white">15 posts</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-400">Content sources</p>
                        <p className="text-xl font-bold text-white">10 included</p>
                      </div>
                    </div>
                  </div>
                  <Button 
                    onClick={() => navigate('/publishing-plan')}
                    className="w-full bg-blue-600 hover:bg-blue-700"
                  >
                    Change Publishing Plan
                  </Button>
                </CardContent>
              </Card>

              {/* Current Plan */}
              <Card className="bg-white/10 border-white/20">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-white">Current Plan</CardTitle>
                      <CardDescription className="text-gray-300">
                        Your current subscription details
                      </CardDescription>
                    </div>
                    <Badge variant="secondary" className="bg-green-500/20 text-green-300">
                      Active
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="flex items-center gap-3">
                      <DollarSign className="h-5 w-5 text-green-400" />
                      <div>
                        <p className="text-white font-medium">$79/month</p>
                        <p className="text-sm text-gray-400">Professional Plan</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Calendar className="h-5 w-5 text-blue-400" />
                      <div>
                        <p className="text-white font-medium">Dec 25, 2024</p>
                        <p className="text-sm text-gray-400">Next billing date</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <CreditCard className="h-5 w-5 text-purple-400" />
                      <div>
                        <p className="text-white font-medium">•••• 1234</p>
                        <p className="text-sm text-gray-400">Payment method</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-3 pt-4">
                    <Button variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
                      Change Plan
                    </Button>
                    <Button variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
                      Update Payment Method
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Billing History */}
              <Card className="bg-white/10 border-white/20">
                <CardHeader>
                  <CardTitle className="text-white">Billing History</CardTitle>
                  <CardDescription className="text-gray-300">
                    View and download your past invoices
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {[
                      { date: 'Nov 25, 2024', amount: '$29.00', status: 'Paid', invoice: 'INV-001' },
                      { date: 'Oct 25, 2024', amount: '$29.00', status: 'Paid', invoice: 'INV-002' },
                      { date: 'Sep 25, 2024', amount: '$29.00', status: 'Paid', invoice: 'INV-003' },
                    ].map((item, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                        <div className="flex items-center gap-4">
                          <div>
                            <p className="text-white font-medium">{item.date}</p>
                            <p className="text-sm text-gray-400">{item.invoice}</p>
                          </div>
                          <Badge variant="secondary" className="bg-green-500/20 text-green-300">
                            {item.status}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-white font-medium">{item.amount}</span>
                          <Button size="sm" variant="ghost" className="text-white hover:bg-white/10">
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Usage */}
              <Card className="bg-white/10 border-white/20">
                <CardHeader>
                  <CardTitle className="text-white">Current Usage</CardTitle>
                  <CardDescription className="text-gray-300">
                    Your usage for the current billing period
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-white/5 rounded-lg">
                      <h3 className="text-white font-medium mb-2">Articles Published</h3>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold text-white">47</span>
                        <span className="text-sm text-gray-400">/ 100</span>
                      </div>
                      <div className="w-full bg-white/10 rounded-full h-2 mt-2">
                        <div className="bg-blue-500 h-2 rounded-full" style={{ width: '47%' }}></div>
                      </div>
                    </div>
                    <div className="p-4 bg-white/5 rounded-lg">
                      <h3 className="text-white font-medium mb-2">Channels Connected</h3>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold text-white">3</span>
                        <span className="text-sm text-gray-400">/ 5</span>
                      </div>
                      <div className="w-full bg-white/10 rounded-full h-2 mt-2">
                        <div className="bg-green-500 h-2 rounded-full" style={{ width: '60%' }}></div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default Billing;
