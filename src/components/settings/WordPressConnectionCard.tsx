
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Eye, EyeOff, Globe, Save, TestTube } from 'lucide-react';
import { WordPressConnectionTester } from './WordPressConnectionTester';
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
  const [showPassword, setShowPassword] = useState(false);
  const [showDiagnostics, setShowDiagnostics] = useState(false);

  const isConnected = Boolean(customer?.wordpress_url);
  
  const handleTestComplete = (success: boolean, details?: any) => {
    if (success) {
      console.log('WordPress connection test successful:', details);
    } else {
      console.error('WordPress connection test failed:', details);
    }
  };

  return (
    <>
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center justify-between">
            <div className="flex items-center">
              <Globe className="w-5 h-5 mr-2" />
              WordPress Connection
            </div>
            {isConnected && (
              <Badge className="bg-green-500/20 text-green-400 border-green-500/20">
                Connected
              </Badge>
            )}
          </CardTitle>
          <CardDescription className="text-gray-300">
            Connect your WordPress website for automatic article publishing via JSON Basic Auth
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Company Information */}
          <div className="space-y-4">
            <Label htmlFor="company" className="text-white">Company/Organization Name</Label>
            <Input
              id="company"
              type="text"
              placeholder="Your Company Name"
              value={wpSettings.company}
              onChange={(e) => onWpInputChange('company', e.target.value)}
              className="bg-white/5 border-white/10 text-white placeholder:text-gray-400"
            />
          </div>

          <Separator className="bg-white/10" />

          {/* WordPress Connection Details */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="wordpress_url" className="text-white">WordPress Site URL</Label>
              <Input
                id="wordpress_url"
                type="url"
                placeholder="https://yoursite.com"
                value={wpSettings.wordpress_url}
                onChange={(e) => onWpInputChange('wordpress_url', e.target.value)}
                className="bg-white/5 border-white/10 text-white placeholder:text-gray-400"
              />
              <p className="text-xs text-gray-400 mt-1">
                Enter your full WordPress site URL (e.g., https://yoursite.com)
              </p>
            </div>

            <div>
              <Label htmlFor="wordpress_username" className="text-white">WordPress Username</Label>
              <Input
                id="wordpress_username"
                type="text"
                placeholder="admin"
                value={wpSettings.wordpress_username}
                onChange={(e) => onWpInputChange('wordpress_username', e.target.value)}
                className="bg-white/5 border-white/10 text-white placeholder:text-gray-400"
              />
            </div>

            <div>
              <Label htmlFor="wordpress_password" className="text-white">WordPress Password</Label>
              <div className="relative">
                <Input
                  id="wordpress_password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Your WordPress password"
                  value={wpSettings.wordpress_password}
                  onChange={(e) => onWpInputChange('wordpress_password', e.target.value)}
                  className="bg-white/5 border-white/10 text-white placeholder:text-gray-400 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-xs text-gray-400 mt-1">
                Use your regular WordPress admin password or an Application Password
              </p>
            </div>
          </div>

          <Separator className="bg-white/10" />

          {/* Publishing Settings */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="wordpress_default_category" className="text-white">Default Category</Label>
              <Input
                id="wordpress_default_category"
                type="text"
                placeholder="blog"
                value={wpSettings.wordpress_default_category}
                onChange={(e) => onWpInputChange('wordpress_default_category', e.target.value)}
                className="bg-white/5 border-white/10 text-white placeholder:text-gray-400"
              />
              <p className="text-xs text-gray-400 mt-1">
                Category name for published articles (will be created if it doesn't exist)
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <Label htmlFor="publishing_mode" className="text-white">Publishing Mode</Label>
                <Select 
                  value={wpSettings.publishing_mode} 
                  onValueChange={(value) => onWpInputChange('publishing_mode', value)}
                >
                  <SelectTrigger className="bg-white/5 border-white/10 text-white">
                    <SelectValue placeholder="Select publishing mode" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-white/10">
                    <SelectItem value="automatic" className="text-white focus:bg-white/10">
                      Automatic - Publish articles immediately
                    </SelectItem>
                    <SelectItem value="manual" className="text-white focus:bg-white/10">
                      Manual - Review before publishing
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                <div>
                  <Label htmlFor="automation_status" className="text-white">Enable Automation</Label>
                  <p className="text-xs text-gray-400">
                    Automatically process and publish content from YouTube channels
                  </p>
                </div>
                <Switch
                  id="automation_status"
                  checked={wpSettings.automation_status === 'active'}
                  onCheckedChange={(checked) => 
                    onWpInputChange('automation_status', checked ? 'active' : 'inactive')
                  }
                />
              </div>
            </div>
          </div>

          {/* Save Button */}
          <Button
            onClick={onSaveSettings}
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            <Save className="w-4 h-4 mr-2" />
            {loading ? 'Saving...' : 'Save WordPress Settings'}
          </Button>
        </CardContent>
      </Card>

      {/* WordPress Connection Diagnostics - Separate Card */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center justify-between">
            <span>WordPress Connection Diagnostics</span>
            <Button
              onClick={() => setShowDiagnostics(!showDiagnostics)}
              variant="outline"
              size="sm"
              className="border-blue-500/20 text-blue-400 hover:bg-blue-500/10"
            >
              <TestTube className="w-4 h-4 mr-1" />
              {showDiagnostics ? 'Hide Diagnostics' : 'Test Connection'}
            </Button>
          </CardTitle>
          <CardDescription className="text-gray-300">
            Test your WordPress connection and troubleshoot any issues
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          {showDiagnostics && (
            <WordPressConnectionTester
              wordpressUrl={wpSettings.wordpress_url}
              username={wpSettings.wordpress_username}
              password={wpSettings.wordpress_password}
              onTestComplete={handleTestComplete}
            />
          )}
        </CardContent>
      </Card>
    </>
  );
};

export default WordPressConnectionCard;
