
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/AppSidebar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DollarSign, CreditCard, Calendar, Download, Settings } from 'lucide-react';

const Billing = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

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
            <div className="max-w-4xl mx-auto space-y-6">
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
