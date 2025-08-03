
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { DollarSign, FileText, Settings, Activity, Calendar, ExternalLink } from 'lucide-react';

interface ClientDetailModalProps {
  client: any;
  isOpen: boolean;
  onClose: () => void;
}

const ClientDetailModal = ({ client, isOpen, onClose }: ClientDetailModalProps) => {
  if (!client) return null;

  // Mock data - replace with real queries
  const usageData = [
    { month: 'Jan', articles: 3, limit: 4 },
    { month: 'Feb', articles: 4, limit: 4 },
    { month: 'Mar', articles: 2, limit: 4 },
    { month: 'Apr', articles: 4, limit: 4 },
    { month: 'May', articles: 3, limit: 4 },
    { month: 'Jun', articles: 2, limit: 4 },
  ];

  const billingHistory = [
    { date: '2024-06-01', amount: 49, status: 'paid', plan: 'Starter' },
    { date: '2024-05-01', amount: 49, status: 'paid', plan: 'Starter' },
    { date: '2024-04-01', amount: 49, status: 'paid', plan: 'Starter' },
    { date: '2024-03-01', amount: 49, status: 'paid', plan: 'Starter' },
  ];

  const recentContent = [
    { title: 'How to Improve SEO Rankings', status: 'published', date: '2024-06-15', views: 1234 },
    { title: 'Digital Marketing Trends 2024', status: 'published', date: '2024-06-10', views: 856 },
    { title: 'Content Strategy Guide', status: 'draft', date: '2024-06-08', views: 0 },
    { title: 'Social Media Best Practices', status: 'published', date: '2024-06-05', views: 2103 },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-slate-900 border-white/10">
        <DialogHeader>
          <DialogTitle className="text-white text-xl">
            {client.name} - Client Details
          </DialogTitle>
          <DialogDescription className="text-gray-300">
            Comprehensive client overview and management
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList className="grid w-full grid-cols-5 bg-white/10">
            <TabsTrigger value="overview" className="data-[state=active]:bg-white/20">Overview</TabsTrigger>
            <TabsTrigger value="usage" className="data-[state=active]:bg-white/20">Usage</TabsTrigger>
            <TabsTrigger value="billing" className="data-[state=active]:bg-white/20">Billing</TabsTrigger>
            <TabsTrigger value="content" className="data-[state=active]:bg-white/20">Content</TabsTrigger>
            <TabsTrigger value="settings" className="data-[state=active]:bg-white/20">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            {/* Client Info Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="bg-white/5 border-white/10">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-gray-300">Plan & Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <Badge className="bg-purple-500/20 text-purple-400">{client.plan_tier}</Badge>
                    <Badge className={client.status === 'active' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}>
                      {client.status}
                    </Badge>
                    <div className="text-white text-lg font-bold">$49/month</div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/5 border-white/10">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-gray-300">WordPress</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1">
                    <div className="text-white font-medium">{new URL(client.wordpress_url).hostname}</div>
                    <div className="text-gray-400 text-sm">{client.wordpress_username}</div>
                    <Button size="sm" variant="outline" className="bg-white/10 border-white/20 text-white">
                      <ExternalLink className="w-3 h-3 mr-1" />
                      Visit Site
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/5 border-white/10">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-gray-300">Account Info</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1">
                    <div className="text-white text-sm">{client.email}</div>
                    <div className="text-gray-400 text-sm">Joined: {new Date(client.created_at).toLocaleDateString()}</div>
                    <div className="text-gray-400 text-sm">Last active: 2h ago</div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Flow Status */}
            <Card className="bg-white/5 border-white/10">
              <CardHeader>
                <CardTitle className="text-white">🔧 Automation Flow Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between p-4 bg-green-500/10 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
                    <div>
                      <div className="text-white font-medium">Flow Running</div>
                      <div className="text-gray-400 text-sm">Last execution: 2h ago</div>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Button size="sm" variant="outline" className="bg-white/10 border-white/20 text-white">
                      View Logs
                    </Button>
                    <Button size="sm" variant="outline" className="bg-yellow-500/20 border-yellow-500/20 text-yellow-400">
                      Pause
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="usage" className="space-y-4">
            <Card className="bg-white/5 border-white/10">
              <CardHeader>
                <CardTitle className="text-white">📊 Usage Analytics (6 Months)</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={usageData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="month" stroke="#9CA3AF" />
                    <YAxis stroke="#9CA3AF" />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#1F2937', 
                        border: '1px solid #374151',
                        borderRadius: '8px'
                      }}
                    />
                    <Line type="monotone" dataKey="articles" stroke="#10B981" strokeWidth={2} name="Articles Generated" />
                    <Line type="monotone" dataKey="limit" stroke="#6B7280" strokeWidth={2} strokeDasharray="5 5" name="Monthly Limit" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="billing" className="space-y-4">
            <Card className="bg-white/5 border-white/10">
              <CardHeader>
                <CardTitle className="text-white">💳 Billing History</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {billingHistory.map((bill, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <DollarSign className="w-4 h-4 text-green-400" />
                        <div>
                          <div className="text-white font-medium">${bill.amount}</div>
                          <div className="text-gray-400 text-sm">{bill.plan} Plan</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-gray-400 text-sm">{new Date(bill.date).toLocaleDateString()}</div>
                        <Badge className="bg-green-500/20 text-green-400">{bill.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="content" className="space-y-4">
            <Card className="bg-white/5 border-white/10">
              <CardHeader>
                <CardTitle className="text-white">📝 Recent Content</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {recentContent.map((content, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <FileText className="w-4 h-4 text-blue-400" />
                        <div>
                          <div className="text-white font-medium">{content.title}</div>
                          <div className="text-gray-400 text-sm">{content.date}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge className={content.status === 'published' ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}>
                          {content.status}
                        </Badge>
                        {content.views > 0 && (
                          <div className="text-gray-400 text-sm">{content.views} views</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="space-y-4">
            <Card className="bg-white/5 border-white/10">
              <CardHeader>
                <CardTitle className="text-white">⚙️ Client Settings</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-4 bg-white/5 rounded-lg">
                    <h4 className="text-white font-medium mb-2">Content Settings</h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div><span className="text-gray-400">Tone:</span> <span className="text-white">{client.tone}</span></div>
                      <div><span className="text-gray-400">Length:</span> <span className="text-white">{client.content_length}</span></div>
                      <div><span className="text-gray-400">Language:</span> <span className="text-white">{client.language_level}</span></div>
                      <div><span className="text-gray-400">Schedule:</span> <span className="text-white">Every 6 hours</span></div>
                    </div>
                  </div>
                  
                  <div className="p-4 bg-white/5 rounded-lg">
                    <h4 className="text-white font-medium mb-2">Call-to-Action</h4>
                    <div className="text-sm">
                      <div><span className="text-gray-400">Text:</span> <span className="text-white">{client.cta_text || 'None set'}</span></div>
                      <div><span className="text-gray-400">Link:</span> <span className="text-white">{client.cta_link || 'None set'}</span></div>
                    </div>
                  </div>

                  <div className="flex space-x-2">
                    <Button className="bg-blue-600 hover:bg-blue-700">
                      Edit Settings
                    </Button>
                    <Button variant="outline" className="bg-white/10 border-white/20 text-white">
                      Reset to Defaults
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default ClientDetailModal;
