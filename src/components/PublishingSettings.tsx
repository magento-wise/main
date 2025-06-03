import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { Loader2, Settings, CheckCircle, AlertCircle } from 'lucide-react';

interface Customer {
  id: string;
  email: string;
  full_name: string;
  company?: string;
  wordpress_url?: string;
  wordpress_username?: string;
  wordpress_password?: string;
  wordpress_default_category?: string;
  publishing_mode: 'automatic' | 'manual';
  brand_settings: any;
  automation_status: 'active' | 'inactive' | 'setup';
}

interface PublishingSettingsProps {
  customer: Customer;
  onUpdate: () => void;
}

const PublishingSettings: React.FC<PublishingSettingsProps> = ({ customer, onUpdate }) => {
  const [loading, setLoading] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const [wpConnectionStatus, setWpConnectionStatus] = useState<'success' | 'error' | null>(null);
  
  const [settings, setSettings] = useState({
    wordpress_url: customer.wordpress_url || '',
    wordpress_username: customer.wordpress_username || '',
    wordpress_password: customer.wordpress_password || '',
    wordpress_default_category: customer.wordpress_default_category || 'blog',
    publishing_mode: customer.publishing_mode,
    automation_status: customer.automation_status,
    company: customer.company || ''
  });

  const handleInputChange = (field: string, value: string) => {
    setSettings(prev => ({ ...prev, [field]: value }));
  };

  const testWordPressConnection = async () => {
    if (!settings.wordpress_url || !settings.wordpress_username || !settings.wordpress_password) {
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
      // Clean up the URL to ensure it's properly formatted
      let wpUrl = settings.wordpress_url.trim();
      if (!wpUrl.startsWith('http://') && !wpUrl.startsWith('https://')) {
        wpUrl = 'https://' + wpUrl;
      }
      if (wpUrl.endsWith('/')) {
        wpUrl = wpUrl.slice(0, -1);
      }

      // Create basic auth header
      const credentials = btoa(`${settings.wordpress_username}:${settings.wordpress_password}`);
      
      // Test connection to WordPress REST API
      const response = await fetch(`${wpUrl}/wp-json/wp/v2/users/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const userData = await response.json();
        setWpConnectionStatus('success');
        toast({
          title: "Connection successful! ✅",
          description: `Connected as: ${userData.name || settings.wordpress_username}`,
        });
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

    } catch (error: any) {
      console.error('WordPress connection test failed:', error);
      setWpConnectionStatus('error');
      
      let errorMessage = "Please check your WordPress credentials and URL";
      
      if (error.message.includes('NetworkError') || error.message.includes('Failed to fetch')) {
        errorMessage = "Cannot reach WordPress site. Check the URL and ensure the site is accessible.";
      } else if (error.message.includes('401')) {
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

  const saveSettings = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('customers')
        .update({
          company: settings.company,
          wordpress_url: settings.wordpress_url,
          wordpress_username: settings.wordpress_username,
          wordpress_password: settings.wordpress_password, // TODO: Encrypt before storing
          wordpress_default_category: settings.wordpress_default_category,
          publishing_mode: settings.publishing_mode,
          automation_status: settings.automation_status,
          updated_at: new Date().toISOString()
        })
        .eq('id', customer.id);

      if (error) throw error;

      toast({
        title: "Settings saved!",
        description: "Your publishing settings have been updated successfully",
      });

      onUpdate();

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

  return (
    <div className="space-y-6">
      {/* WordPress Connection */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">WordPress Connection</CardTitle>
          <CardDescription className="text-gray-300">
            Connect your WordPress site to publish articles automatically
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="wordpress_url" className="text-white">WordPress Site URL</Label>
            <Input
              id="wordpress_url"
              value={settings.wordpress_url}
              onChange={(e) => handleInputChange('wordpress_url', e.target.value)}
              placeholder="https://yoursite.com"
              className="bg-white/10 border-white/20 text-white placeholder-gray-400"
            />
          </div>
          
          <div>
            <Label htmlFor="wordpress_username" className="text-white">WordPress Username</Label>
            <Input
              id="wordpress_username"
              value={settings.wordpress_username}
              onChange={(e) => handleInputChange('wordpress_username', e.target.value)}
              placeholder="Your WordPress admin username"
              className="bg-white/10 border-white/20 text-white placeholder-gray-400"
            />
          </div>
          
          <div>
            <Label htmlFor="wordpress_password" className="text-white">Application Password</Label>
            <Input
              id="wordpress_password"
              type="password"
              value={settings.wordpress_password}
              onChange={(e) => handleInputChange('wordpress_password', e.target.value)}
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
              value={settings.wordpress_default_category}
              onChange={(e) => handleInputChange('wordpress_default_category', e.target.value)}
              placeholder="blog"
              className="bg-white/10 border-white/20 text-white placeholder-gray-400"
            />
          </div>

          <div className="flex items-center space-x-4">
            <Button
              onClick={testWordPressConnection}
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
                Connected
              </div>
            )}
            
            {wpConnectionStatus === 'error' && (
              <div className="flex items-center text-red-400">
                <AlertCircle className="w-4 h-4 mr-2" />
                Connection Failed
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Publishing Preferences */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Publishing Preferences</CardTitle>
          <CardDescription className="text-gray-300">
            Configure how articles are published to your blog
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <Label className="text-white">Publishing Mode</Label>
            <div className="mt-2 space-y-4">
              <div className="flex items-center space-x-3">
                <input
                  type="radio"
                  id="automatic"
                  name="publishing_mode"
                  value="automatic"
                  checked={settings.publishing_mode === 'automatic'}
                  onChange={(e) => handleInputChange('publishing_mode', e.target.value)}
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
                  checked={settings.publishing_mode === 'manual'}
                  onChange={(e) => handleInputChange('publishing_mode', e.target.value)}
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
                checked={settings.automation_status === 'active'}
                onCheckedChange={(checked) => 
                  handleInputChange('automation_status', checked ? 'active' : 'inactive')
                }
              />
              <p className="text-sm text-gray-400 mt-1">
                {settings.automation_status === 'active' 
                  ? 'Content automation is running' 
                  : 'Content automation is paused'
                }
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Company Information */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Company Information</CardTitle>
          <CardDescription className="text-gray-300">
            Optional company details for content personalization
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div>
            <Label htmlFor="company" className="text-white">Company Name</Label>
            <Input
              id="company"
              value={settings.company}
              onChange={(e) => handleInputChange('company', e.target.value)}
              placeholder="Your company name"
              className="bg-white/10 border-white/20 text-white placeholder-gray-400"
            />
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button
          onClick={saveSettings}
          disabled={loading}
          className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600"
        >
          {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          <Settings className="w-4 h-4 mr-2" />
          Save Settings
        </Button>
      </div>
    </div>
  );
};

export default PublishingSettings;
