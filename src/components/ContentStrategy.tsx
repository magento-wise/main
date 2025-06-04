
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Customer } from '@/types/customer';
import ContentGoals from './strategy/ContentGoals';
import AudienceDemographics from './strategy/AudienceDemographics';
import MessagePsychology from './strategy/MessagePsychology';
import ContentStructure from './strategy/ContentStructure';
import SEOKeywords from './strategy/SEOKeywords';
import AutomationStatusBanner from './strategy/AutomationStatusBanner';

interface ContentStrategyProps {
  customer: Customer;
  onUpdate: () => void;
}

const ContentStrategy = ({ customer, onUpdate }: ContentStrategyProps) => {
  const [activeTab, setActiveTab] = useState('goals');

  return (
    <div className="space-y-6">
      <AutomationStatusBanner customer={customer} />
      
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Content Strategy & Voice</CardTitle>
          <CardDescription className="text-gray-300">
            Configure how AI generates content that matches your brand and audience
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-5 bg-white/10">
              <TabsTrigger value="goals" className="text-white data-[state=active]:bg-purple-600">
                Content Goals
              </TabsTrigger>
              <TabsTrigger value="audience" className="text-white data-[state=active]:bg-purple-600">
                Audience Profile
              </TabsTrigger>
              <TabsTrigger value="psychology" className="text-white data-[state=active]:bg-purple-600">
                Message Psychology
              </TabsTrigger>
              <TabsTrigger value="structure" className="text-white data-[state=active]:bg-purple-600">
                Content Structure
              </TabsTrigger>
              <TabsTrigger value="seo" className="text-white data-[state=active]:bg-purple-600">
                SEO Settings
              </TabsTrigger>
            </TabsList>

            <TabsContent value="goals" className="mt-6">
              <ContentGoals customer={customer} onUpdate={onUpdate} />
            </TabsContent>

            <TabsContent value="audience" className="mt-6">
              <AudienceDemographics customer={customer} onUpdate={onUpdate} />
            </TabsContent>

            <TabsContent value="psychology" className="mt-6">
              <MessagePsychology customer={customer} onUpdate={onUpdate} />
            </TabsContent>

            <TabsContent value="structure" className="mt-6">
              <ContentStructure customer={customer} onUpdate={onUpdate} />
            </TabsContent>

            <TabsContent value="seo" className="mt-6">
              <SEOKeywords customer={customer} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default ContentStrategy;
