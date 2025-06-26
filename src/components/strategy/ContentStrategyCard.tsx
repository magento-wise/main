
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Customer } from '@/types/customer';
import { StrategySettings } from '@/hooks/strategy/useContentStrategy';
import ContentStrategyTabs from './ContentStrategyTabs';
import ContentStrategyActions from './ContentStrategyActions';

interface ContentStrategyCardProps {
  customer: Customer;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  settings: StrategySettings;
  isLoading: boolean;
  savedTabs: Set<string>;
  onSettingChange: (key: keyof StrategySettings, value: any) => void;
  onMessageStyleToggle: (style: string) => void;
  onVisualDesignChange: (visualDesign: any) => void;
  onSaveStrategy: () => Promise<void>;
  onResetSettings: () => void;
}

const ContentStrategyCard = ({
  customer,
  activeTab,
  setActiveTab,
  settings,
  isLoading,
  savedTabs,
  onSettingChange,
  onMessageStyleToggle,
  onVisualDesignChange,
  onSaveStrategy,
  onResetSettings
}: ContentStrategyCardProps) => {
  const hasUnsavedChanges = !savedTabs.has('goals') || !savedTabs.has('psychology') || 
                           !savedTabs.has('demographics') || !savedTabs.has('structure');

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white">Content Strategy & Voice</CardTitle>
        <CardDescription className="text-gray-300">
          Configure how AI generates content that matches your brand and audience. 
          <span className="block mt-1 text-blue-400">
            💡 Visual banner settings have been moved to the dedicated "Banner Settings" section
          </span>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ContentStrategyTabs
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          settings={settings}
          customer={customer}
          onSettingChange={onSettingChange}
          onMessageStyleToggle={onMessageStyleToggle}
          onVisualDesignChange={onVisualDesignChange}
        />

        <ContentStrategyActions
          isLoading={isLoading}
          hasUnsavedChanges={hasUnsavedChanges}
          onSaveStrategy={onSaveStrategy}
          onResetSettings={onResetSettings}
        />
      </CardContent>
    </Card>
  );
};

export default ContentStrategyCard;
