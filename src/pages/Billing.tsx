import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { SidebarProvider } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import ApplePayButton from '@/components/billing/ApplePayButton';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DollarSign, CreditCard, Calendar, Download, Settings, Check, Star } from 'lucide-react';

const Billing = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  // Load Stripe buy button script
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://js.stripe.com/v3/buy-button.js';
    script.async = true;
    document.head.appendChild(script);

    return () => {
      // Cleanup script when component unmounts
      const existingScript = document.querySelector('script[src="https://js.stripe.com/v3/buy-button.js"]');
      if (existingScript) {
        document.head.removeChild(existingScript);
      }
    };
  }, []);

  const pricingPlans = [
    {
      name: "STARTER",
      price: 29,
      postsPerMonth: 5,
      youtubeChannels: 3,
      automation: true,
      popular: false
    },
    {
      name: "GROWTH",
      price: 49,
      postsPerMonth: 10,
      youtubeChannels: 5,
      automation: true,
      popular: false
    },
    {
      name: "PROFESSIONAL",
      price: 79,
      postsPerMonth: 15,
      youtubeChannels: 10,
      automation: true,
      popular: true
    }
  ];

  const getPrice = (basePrice: number) => {
    return billingCycle === 'yearly' ? Math.round(basePrice * 0.8) : basePrice;
  };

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
            <div>
              <h1 className="text-2xl font-bold text-white">Billing</h1>
              <p className="text-sm text-gray-300">Manage your subscription and billing</p>
            </div>
          </header>

          <main className="flex-1 p-6">
            <div className="max-w-6xl mx-auto space-y-8">
              {/* Pricing Plans Table */}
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
                  </div>
                </CardHeader>
                
                <CardContent>
                  <div className="overflow-x-auto">
                    <Table className="w-full">
                      <TableHeader>
                        <TableRow className="border-gray-700">
                          <TableHead className="text-gray-300 font-medium">Features</TableHead>
                          {pricingPlans.map((plan) => (
                            <TableHead key={plan.name} className="text-center">
                              <div className="flex flex-col items-center gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-white font-bold text-lg">{plan.name}</span>
                                  {plan.popular && (
                                    <Badge className="bg-purple-500 text-white text-xs">
                                      <Star className="w-3 h-3 mr-1" />
                                      Popular
                                    </Badge>
                                  )}
                                </div>
                                <div className="text-center">
                                  <div className="text-2xl font-bold text-white">
                                    ${getPrice(plan.price)}
                                    <span className="text-sm font-normal text-gray-400">/month</span>
                                  </div>
                                  {billingCycle === 'yearly' && (
                                    <div className="text-xs text-gray-400 mt-1">
                                      Billed ${getPrice(plan.price) * 12} yearly
                                    </div>
                                  )}
                                </div>
                              </div>
                            </TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow className="border-gray-700">
                          <TableCell className="text-gray-300 font-medium">Posts per Month</TableCell>
                          {pricingPlans.map((plan) => (
                            <TableCell key={plan.name} className="text-center">
                              <span className="text-white font-semibold text-lg">{plan.postsPerMonth}</span>
                            </TableCell>
                          ))}
                        </TableRow>
                        <TableRow className="border-gray-700">
                          <TableCell className="text-gray-300 font-medium">YouTube Channels</TableCell>
                          {pricingPlans.map((plan) => (
                            <TableCell key={plan.name} className="text-center">
                              <span className="text-white font-semibold text-lg">{plan.youtubeChannels}</span>
                            </TableCell>
                          ))}
                        </TableRow>
                        <TableRow className="border-gray-700">
                          <TableCell className="text-gray-300 font-medium">Full Automation</TableCell>
                          {pricingPlans.map((plan) => (
                            <TableCell key={plan.name} className="text-center">
                              {plan.automation ? (
                                <Check className="w-6 h-6 text-green-400 mx-auto" />
                              ) : (
                                <span className="text-gray-500">-</span>
                              )}
                            </TableCell>
                          ))}
                        </TableRow>
                        <TableRow className="border-gray-700">
                          <TableCell className="text-gray-300 font-medium">AI Content Generation</TableCell>
                          {pricingPlans.map((plan) => (
                            <TableCell key={plan.name} className="text-center">
                              <Check className="w-6 h-6 text-green-400 mx-auto" />
                            </TableCell>
                          ))}
                        </TableRow>
                        <TableRow className="border-gray-700">
                          <TableCell className="text-gray-300 font-medium">Payment Options</TableCell>
                          {pricingPlans.map((plan) => (
                            <TableCell key={plan.name} className="text-center pt-6">
                              <div className="space-y-3">
                                <Button className={`w-full ${plan.popular ? 'bg-purple-600 hover:bg-purple-700' : 'bg-blue-600 hover:bg-blue-700'} text-white font-semibold py-3`}>
                                  Get {plan.name}
                                </Button>
                                <ApplePayButton
                                  amount={getPrice(plan.price)}
                                  planName={plan.name}
                                />
                              </div>
                            </TableCell>
                          ))}
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>

              {/* Stripe Buy Button Payment Option */}
              <Card className="bg-white/10 border-white/20">
                <CardHeader>
                  <CardTitle className="text-white">Quick Payment Option</CardTitle>
                  <CardDescription className="text-gray-300">
                    Use our secure payment options for immediate access
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="stripe-buy-button-wrapper">
                    <stripe-buy-button
                      buy-button-id="buy_btn_1RWzOsINWli6ErIyvJwH6cIv"
                      publishable-key="pk_test_51RV5xWINWli6ErIye9AIUsFXtQPr8P6mKWBXzUQ4LDa0AZmEwu1VlO2G1dSVEfFy7UGLoaGUoU4V3fCC8vgtmJPl00AnELeAym"
                    />
                  </div>
                  <div className="flex justify-center">
                    <ApplePayButton
                      amount={79}
                      planName="Professional Plan"
                    />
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
                  <Button onClick={() => navigate('/publishing-plan')} className="w-full bg-blue-600 hover:bg-blue-700">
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
                      { date: 'Sep 25, 2024', amount: '$29.00', status: 'Paid', invoice: 'INV-003' }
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
