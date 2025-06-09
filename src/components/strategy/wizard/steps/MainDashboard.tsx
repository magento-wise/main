
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft } from 'lucide-react';
import ArticleStructureBuilder from '../components/ArticleStructureBuilder';
import SmartShufflingSystem from '../components/SmartShufflingSystem';
import DashboardOverview from '../components/DashboardOverview';
import ContentGeneratorView from '../components/ContentGeneratorView';

interface MainDashboardProps {
  formData: any;
  updateFormData: (updates: any) => void;
}

const MainDashboard: React.FC<MainDashboardProps> = ({ formData, updateFormData }) => {
  const [activeView, setActiveView] = useState<'overview' | 'structure' | 'shuffling' | 'generator'>('overview');

  const handleTabChange = (value: string) => {
    setActiveView(value as 'overview' | 'structure' | 'shuffling' | 'generator');
  };

  const handleNavigate = (view: 'structure' | 'shuffling' | 'generator') => {
    setActiveView(view);
  };

  const renderContent = () => {
    switch (activeView) {
      case 'structure':
        return (
          <div className="animate-fade-in">
            <div className="flex items-center mb-6">
              <Button
                variant="ghost"
                onClick={() => setActiveView('overview')}
                className="text-white hover:bg-white/10 mr-4"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </div>
            <ArticleStructureBuilder />
          </div>
        );
      
      case 'shuffling':
        return (
          <div className="animate-fade-in">
            <div className="flex items-center mb-6">
              <Button
                variant="ghost"
                onClick={() => setActiveView('overview')}
                className="text-white hover:bg-white/10 mr-4"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </div>
            <SmartShufflingSystem />
          </div>
        );
      
      case 'generator':
        return (
          <div className="animate-fade-in">
            <div className="flex items-center mb-6">
              <Button
                variant="ghost"
                onClick={() => setActiveView('overview')}
                className="text-white hover:bg-white/10 mr-4"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </div>
            <ContentGeneratorView />
          </div>
        );
      
      default:
        return <DashboardOverview onNavigate={handleNavigate} />;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white mb-2">Content Structure Management</h2>
        <p className="text-gray-300 mb-6">Manage your content templates and generation workflow</p>
      </div>

      <Tabs value={activeView} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-4 bg-white/10">
          <TabsTrigger value="overview" className="text-white data-[state=active]:bg-purple-600">
            Dashboard
          </TabsTrigger>
          <TabsTrigger value="structure" className="text-white data-[state=active]:bg-purple-600">
            Structure Builder
          </TabsTrigger>
          <TabsTrigger value="shuffling" className="text-white data-[state=active]:bg-purple-600">
            Smart Shuffling
          </TabsTrigger>
          <TabsTrigger value="generator" className="text-white data-[state=active]:bg-purple-600">
            Content Generator
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeView} className="mt-6">
          {renderContent()}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default MainDashboard;
