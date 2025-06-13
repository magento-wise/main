import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from '@/hooks/use-toast';
import { Zap, Plus, Bot, Brain, Sparkles, Trash2, Settings, CheckCircle, AlertCircle, Lock, ExternalLink, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { testWordPressConnection } from '@/utils/wordpressUtils';
import { useAuth } from '@/hooks/useAuth';
import ConnectIntegrationModal from './ConnectIntegrationModal';
import SetupInstructionsPanel from './SetupInstructionsPanel';
import ConnectionStatusPanel from './ConnectionStatusPanel';
import AdvancedPublishingOptions from './AdvancedPublishingOptions';
import { Customer } from '@/types/customer';
import { defaultSettings } from '@/hooks/strategy/types';

interface Integration {
  id: string;
  name: string;
  type: 'openai' | 'anthropic' | 'gemini';
  apiKey: string;
  createdAt: Date;
}

const getIntegrationIcon = (type: string) => {
  switch (type) {
    case 'openai': return Bot;
    case 'anthropic': return Brain;
    case 'gemini': return Sparkles;
    default: return Bot;
  }
};

const IntegrationsSection = () => {
  const { user } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const [wpConnectionStatus, setWpConnectionStatus] = useState<'success' | 'error' | null>(null);
  
  const [wpSettings, setWpSettings] = useState({
    wordpress_url: '',
    wordpress_username: '',
    wordpress_password: '',
    wordpress_default_category: 'blog',
    publishing_mode: 'automatic' as 'automatic' | 'manual',
    automation_status: 'inactive' as 'active' | 'inactive',
    company: ''
  });

  const [advancedSettings, setAdvancedSettings] = useState({
    defaultAuthor: 'admin',
    defaultStatus: 'publish',
    featuredImageEnabled: true,
    seoFieldsEnabled: true,
    customFields: '',
    publishingFrequency: 'unlimited',
    timeZone: 'UTC',
    bulkScheduleEnabled: false
  });

  // Load customer data on component mount
  React.useEffect(() => {
    const loadCustomerData = async () => {
      if (!user) return;

      try {
        const { data, error } = await supabase
          .from('customers')
          .select('*')
          .eq('user_id', user.id)
          .single();

        if (error) throw error;

        if (data) {
          // Ensure proper type casting for the database response
          const customerData: Customer = {
            id: data.id,
            email: data.email,
            full_name: data.full_name,
            company: data.company,
            wordpress_url: data.wordpress_url,
            wordpress_username: data.wordpress_username,
            wordpress_password: data.wordpress_password,
            wordpress_default_category: data.wordpress_default_category,
            publishing_mode: (data.publishing_mode as 'automatic' | 'manual') || 'automatic',
            automation_status: (data.automation_status as 'active' | 'inactive' | 'setup') || 'inactive',
            brand_settings: data.brand_settings || {},
            strategy_settings: data.strategy_settings ? (data.strategy_settings as Customer['strategy_settings']) : defaultSettings,
            airtable_table_id: data.airtable_table_id,
            activepieces_workflow_id: data.activepieces_workflow_id,
            user_id: data.user_id,
            created_at: data.created_at,
            updated_at: data.updated_at,
            youtube_api_key: data.youtube_api_key
          };
          
          setCustomer(customerData);
          setWpSettings({
            wordpress_url: data.wordpress_url || '',
            wordpress_username: data.wordpress_username || '',
            wordpress_password: data.wordpress_password || '',
            wordpress_default_category: data.wordpress_default_category || 'blog',
            publishing_mode: (data.publishing_mode as 'automatic' | 'manual') || 'automatic',
            automation_status: (data.automation_status as 'active' | 'inactive') || 'inactive',
            company: data.company || ''
          });
        }
      } catch (error) {
        console.error('Error loading customer data:', error);
      }
    };

    loadCustomerData();
  }, [user]);

  const handleIntegrationAdded = (integration: Omit<Integration, 'id' | 'createdAt'>) => {
    const newIntegration: Integration = {
      ...integration,
      id: crypto.randomUUID(),
      createdAt: new Date()
    };
    setIntegrations(prev => [...prev, newIntegration]);
  };

  const handleDeleteIntegration = (id: string) => {
    setIntegrations(prev => prev.filter(integration => integration.id !== id));
  };

  const handleWpInputChange = (field: string, value: string) => {
    setWpSettings(prev => ({ ...prev, [field]: value }));
  };

  const handleAdvancedSettingChange = (field: string, value: any) => {
    setAdvancedSettings(prev => ({ ...prev, [field]: value }));
  };

  const testWordPressConnectionHandler = async () => {
    if (!wpSettings.wordpress_url || !wpSettings.wordpress_username || !wpSettings.wordpress_password) {
      toast({
        title: "Missing Information",
        description: "Please fill in all WordPress connection fields",
        variant: "destructive"
      });
      return;
    }

    setTestingConnection(true);
    setWpConnectionStatus(null);

    try {
      console.log('Testing WordPress connection...');
      
      let wpUrl = wpSettings.wordpress_url.trim();
      if (!wpUrl.startsWith('http://') && !wpUrl.startsWith('https://')) {
        wpUrl = 'https://' + wpUrl;
      }
      if (wpUrl.endsWith('/')) {
        wpUrl = wpUrl.slice(0, -1);
      }

      const result = await testWordPressConnection(
        wpUrl,
        wpSettings.wordpress_username,
        wpSettings.wordpress_password
      );

      if (result.success) {
        setWpConnectionStatus('success');
        toast({
          title: "Connection successful! ✅",
          description: `Successfully connected to your WordPress site`,
        });
      } else {
        throw new Error(result.error || 'Connection failed');
      }

    } catch (error: any) {
      console.error('WordPress connection test failed:', error);
      setWpConnectionStatus('error');
      
      let errorMessage = "Please check your WordPress credentials and URL";
      
      if (error.message.includes('NetworkError') || error.message.includes('Failed to fetch')) {
        errorMessage = "Cannot reach WordPress site. Check the URL and ensure the site is accessible.";
      } else if (error.message.includes('401') || error.message.includes('Authentication failed')) {
        errorMessage = "Invalid username or password. Make sure you're using an Application Password.";
      } else if (error.message.includes('403')) {
        errorMessage = "Access forbidden. Check user permissions and Application Password.";
      } else if (error.message.includes('404')) {
        errorMessage = "WordPress REST API not found. Ensure WordPress is up to date.";
      }
      
      toast({
        title: "Connection failed ❌",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setTestingConnection(false);
    }
  };

  const saveWordPressSettings = async () => {
    if (!customer) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('customers')
        .update({
          company: wpSettings.company,
          wordpress_url: wpSettings.wordpress_url,
          wordpress_username: wpSettings.wordpress_username,
          wordpress_password: wpSettings.wordpress_password,
          wordpress_default_category: wpSettings.wordpress_default_category,
          publishing_mode: wpSettings.publishing_mode,
          automation_status: wpSettings.automation_status,
          updated_at: new Date().toISOString()
        })
        .eq('id', customer.id);

      if (error) throw error;

      toast({
        title: "Settings saved!",
        description: "Your WordPress settings have been updated successfully",
      });

      // Update local customer state with proper typing
      setCustomer(prev => prev ? { 
        ...prev, 
        company: wpSettings.company,
        wordpress_url: wpSettings.wordpress_url,
        wordpress_username: wpSettings.wordpress_username,
        wordpress_password: wpSettings.wordpress_password,
        wordpress_default_category: wpSettings.wordpress_default_category,
        publishing_mode: wpSettings.publishing_mode,
        automation_status: wpSettings.automation_status as 'active' | 'inactive' | 'setup'
      } : null);

    } catch (error: any) {
      console.error('Error saving settings:', error);
      toast({
        title: "Error saving settings",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const isWebsiteConnected = Boolean(customer?.wordpress_url);

  return (
    <>
      {/* Setup Instructions Panel */}
      <SetupInstructionsPanel />

      {/* Connection Status Panel */}
      <ConnectionStatusPanel 
        isConnected={isWebsiteConnected}
        wordpressUrl={customer?.wordpress_url}
      />

      {/* AI Integrations Card */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10 md:col-span-2">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Zap className="w-5 h-5 mr-2" />
            AI Integrations
          </CardTitle>
          <CardDescription className="text-gray-300">
            Connect AI services to enhance your content generation
          </CardDescription>
        </CardHeader>
        <CardContent>
          {integrations.length === 0 ? (
            <div className="space-y-4">
              <div className="text-gray-400">
                No AI integrations connected yet. Add your first integration.
              </div>
              <Button
                onClick={() => setIsModalOpen(true)}
                className="bg-purple-600 hover:bg-purple-700 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add AI Integration
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <div className="text-sm text-gray-400">
                  {integrations.length} integration{integrations.length !== 1 ? 's' : ''} connected
                </div>
                <Button
                  onClick={() => setIsModalOpen(true)}
                  className="bg-purple-600 hover:bg-purple-700 text-white"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add AI Integration
                </Button>
              </div>
              
              <div className="space-y-3">
                {integrations.map((integration) => {
                  const IconComponent = getIntegrationIcon(integration.type);
                  return (
                    <div
                      key={integration.id}
                      className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10"
                    >
                      <div className="flex items-center gap-3">
                        <IconComponent className="w-5 h-5 text-gray-300" />
                        <div>
                          <div className="font-medium text-white">{integration.name}</div>
                          <div className="text-sm text-gray-400">
                            {integration.type.charAt(0).toUpperCase() + integration.type.slice(1)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="px-2 py-1 bg-green-600/20 text-green-400 text-xs rounded">
                          Connected
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteIntegration(integration.id)}
                          className="text-red-400 hover:text-red-300 hover:bg-red-600/20"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* WordPress Integration Card */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10 md:col-span-2">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Settings className="w-5 h-5 mr-2" />
            WordPress Connection
            {isWebsiteConnected && <Lock className="w-4 h-4 ml-2 text-yellow-400" />}
          </CardTitle>
          <CardDescription className="text-gray-300">
            {isWebsiteConnected 
              ? "Your WordPress site is connected and locked to this account"
              : "Connect your WordPress site to publish articles automatically"
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* One-time setup warning */}
          <Alert className="bg-blue-500/10 border-blue-500/20">
            <AlertCircle className="h-4 w-4 text-blue-400" />
            <AlertDescription className="text-gray-300">
              <div className="space-y-2">
                <div className="font-semibold text-blue-400">⚠️ WordPress Website Connection Policy</div>
                <div className="text-sm">
                  <strong>One Website Per Account:</strong> Each account can be connected to <strong>one WordPress website only</strong>. 
                  Once a website is selected and connected, <strong>it cannot be changed</strong>. 
                  To connect a different website, please create a new account.
                </div>
              </div>
            </AlertDescription>
          </Alert>

          {isWebsiteConnected ? (
            // Website Already Connected - Locked State
            <div className="space-y-4">
              <Alert className="bg-green-500/10 border-green-500/20">
                <CheckCircle className="h-4 w-4 text-green-400" />
                <AlertDescription className="text-green-300">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold">🔒 Your site is connected:</div>
                      <div className="text-sm mt-1 flex items-center">
                        <span className="font-mono bg-black/20 px-2 py-1 rounded">{customer?.wordpress_url}</span>
                        <ExternalLink className="w-3 h-3 ml-2" />
                      </div>
                      <div className="text-xs text-green-200 mt-2">
                        <em>Site selection is now locked for this account.</em>
                      </div>
                    </div>
                  </div>
                </AlertDescription>
              </Alert>

              {/* Still allow editing of credentials and category for the connected site */}
              <div>
                <Label htmlFor="wordpress_username" className="text-white">WordPress Username</Label>
                <Input
                  id="wordpress_username"
                  value={wpSettings.wordpress_username}
                  onChange={(e) => handleWpInputChange('wordpress_username', e.target.value)}
                  placeholder="Your WordPress admin username"
                  className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                />
              </div>
              
              <div>
                <Label htmlFor="wordpress_password" className="text-white">Application Password</Label>
                <Input
                  id="wordpress_password"
                  type="password"
                  value={wpSettings.wordpress_password}
                  onChange={(e) => handleWpInputChange('wordpress_password', e.target.value)}
                  placeholder="WordPress application password"
                  className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                />
                <p className="text-xs text-gray-400 mt-1">
                  Use a WordPress Application Password, not your main password. 
                  <a href="https://make.wordpress.org/core/2020/11/05/application-passwords-integration-guide/" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline ml-1">
                    Learn how to create one
                  </a>
                </p>
              </div>

              <div>
                <Label htmlFor="wordpress_category" className="text-white">Default Category</Label>
                <Input
                  id="wordpress_category"
                  value={wpSettings.wordpress_default_category}
                  onChange={(e) => handleWpInputChange('wordpress_default_category', e.target.value)}
                  placeholder="blog"
                  className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                />
              </div>
            </div>
          ) : (
            // Website Not Connected - Setup Mode
            <div className="space-y-4">
              <div>
                <Label htmlFor="wordpress_url" className="text-white">WordPress Site URL *</Label>
                <Input
                  id="wordpress_url"
                  value={wpSettings.wordpress_url}
                  onChange={(e) => handleWpInputChange('wordpress_url', e.target.value)}
                  placeholder="https://your-website.com"
                  className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                />
                <p className="text-xs text-yellow-400 mt-1">
                  ⚠️ Once connected, this cannot be changed. Choose carefully.
                </p>
              </div>
              
              <div>
                <Label htmlFor="wordpress_username" className="text-white">WordPress Username *</Label>
                <Input
                  id="wordpress_username"
                  value={wpSettings.wordpress_username}
                  onChange={(e) => handleWpInputChange('wordpress_username', e.target.value)}
                  placeholder="Your WordPress admin username"
                  className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                />
              </div>
              
              <div>
                <Label htmlFor="wordpress_password" className="text-white">Application Password *</Label>
                <Input
                  id="wordpress_password"
                  type="password"
                  value={wpSettings.wordpress_password}
                  onChange={(e) => handleWpInputChange('wordpress_password', e.target.value)}
                  placeholder="WordPress application password"
                  className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                />
                <p className="text-xs text-gray-400 mt-1">
                  Use a WordPress Application Password, not your main password. 
                  <a href="https://make.wordpress.org/core/2020/11/05/application-passwords-integration-guide/" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline ml-1">
                    Learn how to create one
                  </a>
                </p>
              </div>

              <div>
                <Label htmlFor="wordpress_category" className="text-white">Default Category</Label>
                <Input
                  id="wordpress_category"
                  value={wpSettings.wordpress_default_category}
                  onChange={(e) => handleWpInputChange('wordpress_default_category', e.target.value)}
                  placeholder="blog"
                  className="bg-white/10 border-white/20 text-white placeholder-gray-400"
                />
              </div>

              {wpConnectionStatus === 'success' && (
                <Alert className="bg-yellow-500/10 border-yellow-500/20">
                  <AlertCircle className="h-4 w-4 text-yellow-400" />
                  <AlertDescription className="text-yellow-300">
                    <div className="font-semibold">Final Warning:</div>
                    <div className="text-sm mt-1">
                      Once you save these settings, <strong>{wpSettings.wordpress_url}</strong> will be permanently linked to your account. 
                      This action cannot be undone. Make sure this is the correct website.
                    </div>
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}

          {/* Test Connection and Save */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                onClick={testWordPressConnectionHandler}
                disabled={testingConnection}
                variant="outline"
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                {testingConnection && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Test Connection
              </Button>
              
              {wpConnectionStatus === 'success' && (
                <div className="flex items-center text-green-400">
                  <CheckCircle className="w-4 h-4 mr-2" />
                  {isWebsiteConnected ? 'Connected' : 'Ready to Connect'}
                </div>
              )}
              
              {wpConnectionStatus === 'error' && (
                <div className="flex items-center text-red-400">
                  <AlertCircle className="w-4 h-4 mr-2" />
                  Connection Failed
                </div>
              )}
            </div>

            <Button
              onClick={saveWordPressSettings}
              disabled={loading || (!isWebsiteConnected && wpConnectionStatus !== 'success')}
              className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600"
            >
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {isWebsiteConnected ? 'Update Settings' : 'Connect Website'}
            </Button>
          </div>

          {/* Publishing Preferences */}
          <div className="space-y-4 pt-4 border-t border-white/10">
            <div>
              <Label className="text-white">Publishing Mode</Label>
              <div className="mt-2 space-y-4">
                <div className="flex items-center space-x-3">
                  <input
                    type="radio"
                    id="automatic"
                    name="publishing_mode"
                    value="automatic"
                    checked={wpSettings.publishing_mode === 'automatic'}
                    onChange={(e) => handleWpInputChange('publishing_mode', e.target.value)}
                    className="text-blue-500"
                  />
                  <div>
                    <Label htmlFor="automatic" className="text-white font-medium">
                      Automatic Publishing
                    </Label>
                    <p className="text-sm text-gray-400">
                      Articles are published immediately after generation
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <input
                    type="radio"
                    id="manual"
                    name="publishing_mode"
                    value="manual"
                    checked={wpSettings.publishing_mode === 'manual'}
                    onChange={(e) => handleWpInputChange('publishing_mode', e.target.value)}
                    className="text-blue-500"
                  />
                  <div>
                    <Label htmlFor="manual" className="text-white font-medium">
                      Manual Review
                    </Label>
                    <p className="text-sm text-gray-400">
                      Review and approve articles before publishing
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <Label className="text-white">Automation Status</Label>
              <div className="mt-2">
                <Switch
                  checked={wpSettings.automation_status === 'active'}
                  onCheckedChange={(checked) => 
                    handleWpInputChange('automation_status', checked ? 'active' : 'inactive')
                  }
                />
                <p className="text-sm text-gray-400 mt-1">
                  {wpSettings.automation_status === 'active' 
                    ? 'Content automation is running' 
                    : 'Content automation is paused'
                  }
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Advanced Publishing Options */}
      <div className="md:col-span-2">
        <AdvancedPublishingOptions
          settings={advancedSettings}
          onSettingChange={handleAdvancedSettingChange}
        />
      </div>

      <ConnectIntegrationModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)}
        onIntegrationAdded={handleIntegrationAdded}
      />
    </>
  );
};

export default IntegrationsSection;
