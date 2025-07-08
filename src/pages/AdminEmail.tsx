import React, { useState } from 'react';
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
  Plus,
  Edit,
  Eye,
  TestTube
} from 'lucide-react';
import { useEmailStats, useEmailTemplates, useEmailActivity, useEmailConfig } from '@/hooks/useEmailData';
import EmailTemplateModal from '@/components/admin/EmailTemplateModal';
import { formatDistanceToNow } from 'date-fns';

const AdminEmail = () => {
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);

  const { data: emailStats, isLoading: statsLoading } = useEmailStats();
  const { data: templates, isLoading: templatesLoading } = useEmailTemplates();
  const { data: activity, isLoading: activityLoading } = useEmailActivity();
  const { data: config, isLoading: configLoading } = useEmailConfig();

  const calculatePercentageChange = (current: number, previous: number) => {
    if (previous === 0) return 0;
    return ((current - previous) / previous) * 100;
  };

  const maskEmail = (email: string) => {
    const [username, domain] = email.split('@');
    const maskedUsername = username.slice(0, 2) + '*'.repeat(Math.max(0, username.length - 2));
    return `${maskedUsername}@${domain}`;
  };

  const handleEditTemplate = (template: any) => {
    setSelectedTemplate(template);
    setIsTemplateModalOpen(true);
  };

  const getConfigValue = (key: string) => {
    return config?.find(c => c.setting_key === key)?.setting_value || '';
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'active':
      case 'delivered':
      case 'opened':
        return 'default';
      case 'draft':
      case 'sent':
        return 'secondary';
      default:
        return 'secondary';
    }
  };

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
              <div className="text-2xl font-bold text-white">
                {statsLoading ? "..." : emailStats?.current.total_sent.toLocaleString() || "0"}
              </div>
              {emailStats && (
                <div className="flex items-center text-xs text-green-400">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  +{calculatePercentageChange(emailStats.current.total_sent, emailStats.previous.total_sent).toFixed(1)}% from last period
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 backdrop-blur-md border-slate-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-300">Open Rate</CardTitle>
              <BarChart3 className="h-4 w-4 text-green-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {statsLoading ? "..." : `${emailStats?.current.open_rate || 0}%`}
              </div>
              {emailStats && (
                <div className="flex items-center text-xs text-green-400">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  +{calculatePercentageChange(emailStats.current.open_rate, emailStats.previous.open_rate).toFixed(1)}% from last period
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 backdrop-blur-md border-slate-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-300">Click Rate</CardTitle>
              <Users className="h-4 w-4 text-purple-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {statsLoading ? "..." : `${emailStats?.current.click_rate || 0}%`}
              </div>
              {emailStats && (
                <div className="flex items-center text-xs text-green-400">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  +{calculatePercentageChange(emailStats.current.click_rate, emailStats.previous.click_rate).toFixed(1)}% from last period
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 backdrop-blur-md border-slate-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-300">Bounce Rate</CardTitle>
              <AlertCircle className="h-4 w-4 text-red-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {statsLoading ? "..." : `${emailStats?.current.bounce_rate || 0}%`}
              </div>
              {emailStats && (
                <div className="flex items-center text-xs text-green-400">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  {calculatePercentageChange(emailStats.current.bounce_rate, emailStats.previous.bounce_rate).toFixed(1)}% from last period
                </div>
              )}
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
                {templatesLoading ? (
                  <div className="text-slate-400">Loading templates...</div>
                ) : (
                  templates?.map((template) => (
                    <div key={template.id} className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg">
                      <div className="flex-1">
                        <p className="text-white font-medium">{template.template_name}</p>
                        <p className="text-sm text-slate-400">
                          Last used: {template.last_used_at 
                            ? formatDistanceToNow(new Date(template.last_used_at), { addSuffix: true })
                            : 'Never'
                          }
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={getStatusBadgeVariant(template.status)}>
                          {template.status}
                        </Badge>
                        <div className="flex gap-1">
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="h-8 w-8 p-0 text-slate-400 hover:text-white"
                            onClick={() => handleEditTemplate(template)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="h-8 w-8 p-0 text-slate-400 hover:text-white"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="h-8 w-8 p-0 text-slate-400 hover:text-white"
                          >
                            <TestTube className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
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
                {activityLoading ? (
                  <div className="text-slate-400">Loading activity...</div>
                ) : (
                  activity?.slice(0, 6).map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg">
                      <div>
                        <p className="text-white font-medium">{item.event_type} email</p>
                        <p className="text-sm text-slate-400">To: {maskEmail(item.recipient_email)}</p>
                        {item.subject_line && (
                          <p className="text-xs text-slate-500 truncate max-w-[200px]">{item.subject_line}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <Badge variant={getStatusBadgeVariant(item.status)}>
                          {item.status}
                        </Badge>
                        <p className="text-xs text-slate-400 mt-1">
                          {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                  ))
                )}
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
                <p className="text-sm text-slate-400">
                  {configLoading ? "Loading..." : `${getConfigValue('smtp_service')} (${getConfigValue('sender_email')})`}
                </p>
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
                <Badge className="mt-2 bg-green-500/20 text-green-400">
                  {configLoading ? "Loading..." : getConfigValue('edge_function_status')}
                </Badge>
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

        {/* Template Modal */}
        <EmailTemplateModal
          template={selectedTemplate}
          isOpen={isTemplateModalOpen}
          onClose={() => {
            setIsTemplateModalOpen(false);
            setSelectedTemplate(null);
          }}
        />

      </div>
    </div>
  );
};

export default AdminEmail;