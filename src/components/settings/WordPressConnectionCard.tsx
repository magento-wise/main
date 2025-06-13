
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Globe, Save, Loader2 } from 'lucide-react';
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
}

const WordPressConnectionCard: React.FC<WordPressConnectionCardProps> = ({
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
            </div>
            {isConnected && (
              <Badge className="bg-green-500/20 text-green-400 border-green-500/20">
                Connected
              </Badge>
            )}
          </CardTitle>
          <CardDescription className="text-gray-300">
            Connect your WordPress website for automatic article publishing. 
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
