import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Mail, 
  Send, 
  Settings, 
  Users, 
  BarChart3, 
  Clock,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Filter,
  Search,
  Plus
} from 'lucide-react';

const AdminEmail = () => {
  return (
    <div className="bg-gradient-to-br from-slate-900 via-purple-900 to-indigo-900 min-h-screen p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Email Management</h1>
            <p className="text-slate-300">Manage email communications and templates</p>
          </div>
          <div className="flex gap-3">
            <Button className="bg-blue-600 hover:bg-blue-700 text-white">
              <Plus className="w-4 h-4 mr-2" />
              New Campaign
            </Button>
            <Button variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-800">
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </Button>
          </div>
        </div>

        {/* Email Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="bg-slate-800/50 backdrop-blur-md border-slate-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-300">Total Sent</CardTitle>
              <Mail className="h-4 w-4 text-blue-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">12,543</div>
              <div className="flex items-center text-xs text-green-400">
                <TrendingUp className="w-3 h-3 mr-1" />
                +12.3% from last month
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 backdrop-blur-md border-slate-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-300">Open Rate</CardTitle>
              <BarChart3 className="h-4 w-4 text-green-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">68.2%</div>
              <div className="flex items-center text-xs text-green-400">
                <TrendingUp className="w-3 h-3 mr-1" />
                +2.1% from last month
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 backdrop-blur-md border-slate-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-300">Click Rate</CardTitle>
              <Users className="h-4 w-4 text-purple-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">24.7%</div>
              <div className="flex items-center text-xs text-green-400">
                <TrendingUp className="w-3 h-3 mr-1" />
                +1.8% from last month
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 backdrop-blur-md border-slate-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-300">Bounce Rate</CardTitle>
              <AlertCircle className="h-4 w-4 text-red-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">2.1%</div>
              <div className="flex items-center text-xs text-green-400">
                <TrendingUp className="w-3 h-3 mr-1" />
                -0.3% from last month
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Email Templates */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="bg-slate-800/50 backdrop-blur-md border-slate-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Send className="w-5 h-5 text-blue-400" />
                Email Templates
              </CardTitle>
              <CardDescription className="text-slate-400">
                Manage and customize email templates
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { name: 'Welcome Email', status: 'active', lastUsed: '2 hours ago' },
                  { name: 'Password Reset', status: 'active', lastUsed: '1 day ago' },
                  { name: 'Article Notification', status: 'active', lastUsed: '3 hours ago' },
                  { name: 'Weekly Newsletter', status: 'draft', lastUsed: '5 days ago' },
                ].map((template, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg">
                    <div>
                      <p className="text-white font-medium">{template.name}</p>
                      <p className="text-sm text-slate-400">Last used: {template.lastUsed}</p>
                    </div>
                    <Badge variant={template.status === 'active' ? 'default' : 'secondary'}>
                      {template.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 backdrop-blur-md border-slate-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-purple-400" />
                Recent Activity
              </CardTitle>
              <CardDescription className="text-slate-400">
                Latest email sending activity
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { action: 'Password reset sent', email: 'user@example.com', time: '5 minutes ago', status: 'delivered' },
                  { action: 'Welcome email sent', email: 'newuser@example.com', time: '12 minutes ago', status: 'delivered' },
                  { action: 'Article notification sent', email: 'subscriber@example.com', time: '1 hour ago', status: 'opened' },
                  { action: 'Newsletter sent', email: 'all subscribers', time: '2 hours ago', status: 'in progress' },
                ].map((activity, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg">
                    <div>
                      <p className="text-white font-medium">{activity.action}</p>
                      <p className="text-sm text-slate-400">To: {activity.email}</p>
                    </div>
                    <div className="text-right">
                      <Badge variant={activity.status === 'delivered' ? 'default' : 'secondary'}>
                        {activity.status}
                      </Badge>
                      <p className="text-xs text-slate-400 mt-1">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Email Configuration */}
        <Card className="bg-slate-800/50 backdrop-blur-md border-slate-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Settings className="w-5 h-5 text-green-400" />
              Email Configuration
            </CardTitle>
            <CardDescription className="text-slate-400">
              Current email service settings and configuration
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="p-4 bg-slate-700/50 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="w-4 h-4 text-green-400" />
                  <h3 className="text-white font-medium">SMTP Service</h3>
                </div>
                <p className="text-sm text-slate-400">Resend (support@authorityrank.app)</p>
                <Badge className="mt-2 bg-green-500/20 text-green-400">Active</Badge>
              </div>

              <div className="p-4 bg-slate-700/50 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="w-4 h-4 text-green-400" />
                  <h3 className="text-white font-medium">Authentication</h3>
                </div>
                <p className="text-sm text-slate-400">Password reset & signup emails</p>
                <Badge className="mt-2 bg-green-500/20 text-green-400">Configured</Badge>
              </div>

              <div className="p-4 bg-slate-700/50 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="w-4 h-4 text-green-400" />
                  <h3 className="text-white font-medium">Edge Function</h3>
                </div>
                <p className="text-sm text-slate-400">send-auth-email function</p>
                <Badge className="mt-2 bg-green-500/20 text-green-400">Deployed</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card className="bg-slate-800/50 backdrop-blur-md border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Quick Actions</CardTitle>
            <CardDescription className="text-slate-400">
              Commonly used email management tasks
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Button className="bg-blue-600 hover:bg-blue-700 text-white h-12">
                <Mail className="w-4 h-4 mr-2" />
                Send Test Email
              </Button>
              <Button className="bg-purple-600 hover:bg-purple-700 text-white h-12">
                <Filter className="w-4 h-4 mr-2" />
                View Email Logs
              </Button>
              <Button className="bg-green-600 hover:bg-green-700 text-white h-12">
                <Users className="w-4 h-4 mr-2" />
                Manage Subscribers
              </Button>
              <Button className="bg-orange-600 hover:bg-orange-700 text-white h-12">
                <BarChart3 className="w-4 h-4 mr-2" />
                View Analytics
              </Button>
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
};

export default AdminEmail;