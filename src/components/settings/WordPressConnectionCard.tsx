
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from '@/hooks/use-toast';
import { Settings, CheckCircle, AlertCircle, Lock, ExternalLink, Loader2 } from 'lucide-react';
import { testWordPressConnection } from '@/utils/wordpressUtils';
import { Customer } from '@/types/customer';
import { WordPressSettings } from './IntegrationTypes';

interface WordPressConnectionCardProps {
  customer: Customer | null;
  wpSettings: WordPressSettings;
  onWpInputChange: (field: string, value: string) => void;
  onSaveSettings: () => void;
  loading: boolean;
}

const WordPressConnectionCard: React.FC<WordPressConnectionCardProps> = ({
  customer,
  wpSettings,
  onWpInputChange,
  onSaveSettings,
  loading
}) => {
  const [testingConnection, setTestingConnection] = useState(false);
  const [wpConnectionStatus, setWpConnectionStatus] = useState<'success' | 'error' | null>(null);

  const isWebsiteConnected = Boolean(customer?.wordpress_url);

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
      console.log('Testing WordPress connection with JSON Basic Authentication...');
      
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
          description: `Successfully connected to your WordPress site via JSON Basic Auth`,
        });
      } else {
        throw new Error(result.error || 'Connection failed');
      }

    } catch (error: any) {
      console.error('WordPress connection test failed:', error);
      setWpConnectionStatus('error');
      
      let errorMessage = "Please check your WordPress credentials and ensure JSON Basic Auth plugin is installed";
      
      if (error.message.includes('NetworkError') || error.message.includes('Failed to fetch')) {
        errorMessage = "Cannot reach WordPress site. Check the URL and ensure the site is accessible.";
      } else if (error.message.includes('401') || error.message.includes('Authentication failed')) {
        errorMessage = "Invalid username or password. Ensure JSON Basic Auth plugin is active.";
      } else if (error.message.includes('403')) {
        errorMessage = "Access forbidden. Check user permissions and JSON Basic Auth configuration.";
      } else if (error.message.includes('404')) {
        errorMessage = "WordPress REST API not found. Ensure WordPress is up to date and JSON Basic Auth is installed.";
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

  return (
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
            : "Connect your WordPress site using JSON Basic Authentication"
          }
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* JSON Basic Auth Plugin Requirement */}
        <Alert className="bg-blue-500/10 border-blue-500/20">
          <AlertCircle className="h-4 w-4 text-blue-400" />
          <AlertDescription className="text-gray-300">
            <div className="space-y-2">
              <div className="font-semibold text-blue-400">📋 Prerequisites Required</div>
              <div className="text-sm">
                <strong>JSON Basic Authentication Plugin:</strong> This connection method requires the 
                <strong> JSON Basic Authentication</strong> plugin to be installed and activated on your WordPress site. 
                This plugin enables secure API access using your regular WordPress username and password.
              </div>
              <div className="text-xs text-blue-200 mt-2">
                <em>Plugin available at: WordPress.org plugin directory or GitHub</em>
              </div>
            </div>
          </AlertDescription>
        </Alert>

        {/* One-time setup warning */}
        <Alert className="bg-yellow-500/10 border-yellow-500/20">
          <AlertCircle className="h-4 w-4 text-yellow-400" />
          <AlertDescription className="text-gray-300">
            <div className="space-y-2">
              <div className="font-semibold text-yellow-400">⚠️ WordPress Website Connection Policy</div>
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
                onChange={(e) => onWpInputChange('wordpress_username', e.target.value)}
                placeholder="Your WordPress admin username"
                className="bg-white/10 border-white/20 text-white placeholder-gray-400"
              />
            </div>
            
            <div>
              <Label htmlFor="wordpress_password" className="text-white">WordPress Password</Label>
              <Input
                id="wordpress_password"
                type="password"
                value={wpSettings.wordpress_password}
                onChange={(e) => onWpInputChange('wordpress_password', e.target.value)}
                placeholder="Your regular WordPress password"
                className="bg-white/10 border-white/20 text-white placeholder-gray-400"
              />
              <p className="text-xs text-gray-400 mt-1">
                Use your regular WordPress login password. The JSON Basic Auth plugin handles secure authentication.
              </p>
            </div>

            <div>
              <Label htmlFor="wordpress_category" className="text-white">Default Category</Label>
              <Input
                id="wordpress_category"
                value={wpSettings.wordpress_default_category}
                onChange={(e) => onWpInputChange('wordpress_default_category', e.target.value)}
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
                onChange={(e) => onWpInputChange('wordpress_url', e.target.value)}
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
                onChange={(e) => onWpInputChange('wordpress_username', e.target.value)}
                placeholder="Your WordPress admin username"
                className="bg-white/10 border-white/20 text-white placeholder-gray-400"
              />
            </div>
            
            <div>
              <Label htmlFor="wordpress_password" className="text-white">WordPress Password *</Label>
              <Input
                id="wordpress_password"
                type="password"
                value={wpSettings.wordpress_password}
                onChange={(e) => onWpInputChange('wordpress_password', e.target.value)}
                placeholder="Your regular WordPress password"
                className="bg-white/10 border-white/20 text-white placeholder-gray-400"
              />
              <p className="text-xs text-gray-400 mt-1">
                Use your regular WordPress login password. The JSON Basic Auth plugin handles secure authentication.
              </p>
            </div>

            <div>
              <Label htmlFor="wordpress_category" className="text-white">Default Category</Label>
              <Input
                id="wordpress_category"
                value={wpSettings.wordpress_default_category}
                onChange={(e) => onWpInputChange('wordpress_default_category', e.target.value)}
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
            onClick={onSaveSettings}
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
                  onChange={(e) => onWpInputChange('publishing_mode', e.target.value)}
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
                  onChange={(e) => onWpInputChange('publishing_mode', e.target.value)}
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
                  onWpInputChange('automation_status', checked ? 'active' : 'inactive')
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
  );
};

export default WordPressConnectionCard;
