
import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Settings, Eye, Sparkles } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useCustomerData } from '@/hooks/strategy/useCustomerData';
import BannerPreviewWindow from './BannerPreviewWindow';

const BannerSettingsManager = () => {
  const { user, loading } = useAuth();
  const { data: customer, isLoading: customerLoading } = useCustomerData(user, loading);

  if (loading || customerLoading) {
    return (
      <div className="text-center text-white">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto"></div>
        <p className="mt-2">Loading banner settings...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6 text-center">
          <p className="text-white">Please log in to access banner settings.</p>
        </CardContent>
      </Card>
    );
  }

  // Safely extract visualDesign settings with proper type checking
  let visualDesignSettings = null;
  if (customer?.strategy_settings && typeof customer.strategy_settings === 'object' && customer.strategy_settings !== null && !Array.isArray(customer.strategy_settings)) {
    const strategyObj = customer.strategy_settings as Record<string, any>;
    visualDesignSettings = strategyObj.visualDesign || null;
  }

  return (
    <div className="space-y-6">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Sparkles className="w-5 h-5 mr-2" />
            Banner Generation & Settings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="preview" className="w-full">
            <TabsList className="grid w-full grid-cols-2 bg-black/20 border border-white/10">
              <TabsTrigger value="preview" className="text-white data-[state=active]:bg-purple-600">
                <Eye className="w-4 h-4 mr-2" />
                Preview Generator
              </TabsTrigger>
              <TabsTrigger value="settings" className="text-white data-[state=active]:bg-purple-600">
                <Settings className="w-4 h-4 mr-2" />
                Banner Settings
              </TabsTrigger>
            </TabsList>

            <div className="mt-6">
              <TabsContent value="preview" className="space-y-4">
                <BannerPreviewWindow visualDesignSettings={visualDesignSettings} />
              </TabsContent>

              <TabsContent value="settings" className="space-y-4">
                <Card className="bg-white/5 backdrop-blur-md border-white/10">
                  <CardContent className="p-6">
                    <div className="text-center text-gray-400">
                      <Settings className="w-16 h-16 mx-auto mb-4 opacity-50" />
                      <p className="mb-2">Banner settings configuration coming soon.</p>
                      <p className="text-sm">
                        For now, you can configure your visual design preferences in the Content Strategy section.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </div>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default BannerSettingsManager;
