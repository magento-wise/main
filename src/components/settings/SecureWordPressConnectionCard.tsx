
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Globe, Save, Loader2 } from 'lucide-react';
import { Customer } from '@/types/customer';
import { WordPressSettings } from './IntegrationTypes';
import { CompanyInfoSection } from './wordpress/CompanyInfoSection';
import { WordPressConnectionDetails } from './wordpress/WordPressConnectionDetails';
import { PublishingSettings } from './wordpress/PublishingSettings';
import { WordPressDiagnosticsCard } from './wordpress/WordPressDiagnosticsCard';
import ConnectionStatusIndicator from './ConnectionStatusIndicator';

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
  return (
    <>
      {/* Connection Status Indicator */}
      <ConnectionStatusIndicator 
        customer={customer}
        wpSettings={wpSettings}
      />

      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Globe className="w-5 h-5 mr-2" />
            WordPress Connection Setup
          </CardTitle>
          <CardDescription className="text-gray-300">
            Configure your WordPress website for automatic article publishing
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
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save WordPress Settings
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
