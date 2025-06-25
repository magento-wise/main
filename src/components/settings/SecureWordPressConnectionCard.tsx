
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Globe, Save, Loader2, ExternalLink, Shield } from 'lucide-react';
import { Customer } from '@/types/customer';
import { WordPressSettings } from '../IntegrationTypes';
import { CompanyInfoSection } from '../wordpress/CompanyInfoSection';
import { WordPressConnectionDetails } from '../wordpress/WordPressConnectionDetails';
import { PublishingSettings } from '../wordpress/PublishingSettings';
import { WordPressDiagnosticsCard } from '../wordpress/WordPressDiagnosticsCard';

interface SecureWordPressConnectionCardProps {
  customer: Customer | null;
  wpSettings: WordPressSettings;
  onWpInputChange: (field: string, value: string) => void;
  onSaveSettings: () => void;
  loading: boolean;
}

const SecureWordPressConnectionCard: React.FC<SecureWordPressConnectionCardProps> = ({
  customer,
  wpSettings,
  onWpInputChange,
  onSaveSettings,
  loading
}) => {
  const isConnected = Boolean(customer?.wordpress_url);

  return (
    <>
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center justify-between">
            <div className="flex items-center">
              <Globe className="w-5 h-5 mr-2" />
              WordPress Connection
              <Shield className="w-4 h-4 ml-2 text-green-400" title="Secure encrypted storage" />
            </div>
            {isConnected && (
              <Badge className="bg-green-500/20 text-green-400 border-green-500/20">
                Connected
              </Badge>
            )}
          </CardTitle>
          <CardDescription className="text-gray-300">
            Connect your WordPress website for automatic article publishing with end-to-end encryption.
            {isConnected && (
              <div className="mt-2 flex items-center gap-2">
                <span className="text-green-400">✅ Connected to:</span>
                <a 
                  href={customer?.wordpress_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:text-blue-300 underline flex items-center gap-1"
                >
                  {customer?.wordpress_url}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Security Notice */}
          <Alert className="bg-green-500/10 border-green-500/20">
            <Shield className="h-4 w-4 text-green-400" />
            <AlertDescription className="text-green-300">
              <div className="font-semibold mb-1">🔒 Enhanced Security</div>
              Your WordPress credentials are encrypted before storage and automatically decrypted only when needed for API calls. 
              All connection attempts are logged and rate-limited for your protection.
            </AlertDescription>
          </Alert>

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
                Testing & Saving Securely...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                {isConnected ? 'Update Connection & Save Settings' : 'Test Connection & Save Settings'}
              </>
            )}
          </Button>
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

export default SecureWordPressConnectionCard;
