
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Globe, Save, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { Customer } from '@/types/customer';
import { WordPressSettings } from './IntegrationTypes';
import { CompanyInfoSection } from './wordpress/CompanyInfoSection';
import { WordPressConnectionDetails } from './wordpress/WordPressConnectionDetails';
import { PublishingSettings } from './wordpress/PublishingSettings';
import { WordPressDiagnosticsCard } from './wordpress/WordPressDiagnosticsCard';

interface WordPressConnectionCardProps {
  customer: Customer | null;
  wpSettings: WordPressSettings;
  onWpInputChange: (field: string, value: string) => void;
  onSaveSettings: () => void;
  loading: boolean;
  initialLoad?: boolean;
}

const WordPressConnectionCard: React.FC<WordPressConnectionCardProps> = ({
  customer,
  wpSettings,
  onWpInputChange,
  onSaveSettings,
  loading,
  initialLoad = false
}) => {
  const isConnected = Boolean(customer?.wordpress_url && customer?.wordpress_username);
  const hasCredentials = Boolean(wpSettings.wordpress_url && wpSettings.wordpress_username && wpSettings.wordpress_password);

  if (initialLoad) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-400 mx-auto mb-4" />
          <p className="text-white">Loading WordPress settings...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center justify-between">
            <div className="flex items-center">
              <Globe className="w-5 h-5 mr-2" />
              WordPress Connection
            </div>
            <div className="flex items-center gap-2">
              {isConnected && (
                <Badge className="bg-green-500/20 text-green-400 border-green-500/20">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Connected
                </Badge>
              )}
              {hasCredentials && !isConnected && (
                <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/20">
                  <AlertCircle className="w-3 h-3 mr-1" />
                  Credentials Set
                </Badge>
              )}
              {!hasCredentials && (
                <Badge className="bg-gray-500/20 text-gray-400 border-gray-500/20">
                  Not Configured
                </Badge>
              )}
            </div>
          </CardTitle>
          <CardDescription className="text-gray-300">
            Connect your WordPress website for automatic article publishing. 
            {isConnected && (
              <div className="mt-2 text-sm">
                <span className="text-green-400">✓ Connected to:</span>{' '}
                <span className="font-mono text-blue-300">{customer?.wordpress_url}</span>
              </div>
            )}
            {hasCredentials && !isConnected && (
              <div className="mt-2 text-sm">
                <span className="text-yellow-400">⚠ Credentials configured for:</span>{' '}
                <span className="font-mono text-blue-300">{wpSettings.wordpress_url}</span>
              </div>
            )}
            Connection will be tested automatically when you save.
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          <CompanyInfoSection
            company={wpSettings.company}
            onCompanyChange={(value) => onWpInputChange('company', value)}
          />

          <Separator className="bg-white/10" />

          <WordPressConnectionDetails
            wordpress_url={wpSettings.wordpress_url}
            wordpress_username={wpSettings.wordpress_username}
            wordpress_password={wpSettings.wordpress_password}
            onInputChange={onWpInputChange}
          />

          <Separator className="bg-white/10" />

          <PublishingSettings
            wordpress_default_category={wpSettings.wordpress_default_category}
            publishing_mode={wpSettings.publishing_mode}
            automation_status={wpSettings.automation_status}
            onInputChange={onWpInputChange}
          />

          <Button
            onClick={onSaveSettings}
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Testing & Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Test Connection & Save Settings
              </>
            )}
          </Button>

          {/* Settings Auto-Save Indicator */}
          <div className="text-center text-xs text-gray-400">
            Settings are automatically saved as you type
          </div>

          {/* Current Settings Display */}
          {(hasCredentials) && (
            <div className="mt-4 p-3 bg-black/20 rounded-lg border border-white/10">
              <h4 className="text-sm font-medium text-white mb-2">Current Settings:</h4>
              <div className="space-y-1 text-xs text-gray-300">
                <div><span className="text-gray-400">Company:</span> {wpSettings.company || 'Not set'}</div>
                <div><span className="text-gray-400">WordPress URL:</span> {wpSettings.wordpress_url || 'Not set'}</div>
                <div><span className="text-gray-400">Username:</span> {wpSettings.wordpress_username || 'Not set'}</div>
                <div><span className="text-gray-400">Password:</span> {wpSettings.wordpress_password ? '••••••••' : 'Not set'}</div>
                <div><span className="text-gray-400">Category:</span> {wpSettings.wordpress_default_category}</div>
                <div><span className="text-gray-400">Publishing Mode:</span> {wpSettings.publishing_mode}</div>
                <div><span className="text-gray-400">Automation:</span> {wpSettings.automation_status}</div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <WordPressDiagnosticsCard
        wordpress_url={wpSettings.wordpress_url}
        wordpress_username={wpSettings.wordpress_username}
        wordpress_password={wpSettings.wordpress_password}
      />
    </>
  );
};

export default WordPressConnectionCard;
