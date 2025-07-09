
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
  autoSaveStatus?: 'idle' | 'saving' | 'saved' | 'error';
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
  onResetSettings,
  autoSaveStatus = 'idle'
}: ContentStrategyCardProps) => {
  const hasUnsavedChanges = !savedTabs.has('goals') || !savedTabs.has('psychology') || 
                           !savedTabs.has('demographics') || !savedTabs.has('structure') || 
                           !savedTabs.has('visual');

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-white">Content Strategy & Voice</CardTitle>
            <CardDescription className="text-gray-300">
              Configure how AI generates content that matches your brand and audience.
            </CardDescription>
          </div>
          {autoSaveStatus === 'saving' && (
            <div className="flex items-center text-blue-400 text-sm">
              <div className="w-2 h-2 bg-blue-400 rounded-full mr-2 animate-pulse" />
              Auto-saving...
            </div>
          )}
        </div>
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
