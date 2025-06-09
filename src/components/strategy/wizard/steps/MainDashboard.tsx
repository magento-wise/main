
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Plus, 
  BarChart3, 
  FileText, 
  Target, 
  TrendingUp,
  Settings,
  Shuffle,
  Wand2,
  Clock,
  CheckCircle,
  ArrowLeft,
  Layout
} from 'lucide-react';
import ArticleStructureBuilder from '../components/ArticleStructureBuilder';
import SmartShufflingSystem from '../components/SmartShufflingSystem';

interface MainDashboardProps {
  formData: any;
  updateFormData: (updates: any) => void;
}

const MainDashboard: React.FC<MainDashboardProps> = ({ formData, updateFormData }) => {
  const [activeView, setActiveView] = useState<'overview' | 'structure' | 'shuffling' | 'generator'>('overview');

  const statsData = [
    {
      title: "Total Templates",
      value: "12",
      icon: FileText,
      description: "Available content templates"
    },
    {
      title: "Active Structures", 
      value: "8",
      icon: Target,
      description: "Currently active structures"
    },
    {
      title: "Generated Content",
      value: "247",
      icon: BarChart3,
      description: "Total content pieces created"
    },
    {
      title: "Success Rate",
      value: "94%",
      icon: TrendingUp,
      description: "Content performance rate"
    }
  ];

  const templateCards = [
    {
      title: "Blog Post Template",
      description: "Standard blog post structure with intro, body, and conclusion",
      lastUsed: "2 days ago",
      status: "Active"
    },
    {
      title: "Product Review",
      description: "Template for reviewing products with pros/cons structure",
      lastUsed: "1 week ago", 
      status: "Active"
    },
    {
      title: "Tutorial Guide",
      description: "Step-by-step tutorial template with clear instructions",
      lastUsed: "3 days ago",
      status: "Active"
    }
  ];

  const recentActivity = [
    {
      action: "Created new template",
      template: "How-to Guide",
      time: "2 hours ago"
    },
    {
      action: "Generated content",
      template: "Product Review",
      time: "4 hours ago"
    },
    {
      action: "Updated structure",
      template: "Blog Post",
      time: "1 day ago"
    }
  ];

  const handleTabChange = (value: string) => {
    setActiveView(value as 'overview' | 'structure' | 'shuffling' | 'generator');
  };

  const renderOverviewContent = () => (
    <div className="space-y-6 animate-fade-in">
      {/* Quick Tools */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card 
          className="bg-white/5 backdrop-blur-md border-white/10 cursor-pointer transition-all hover:bg-white/10 hover:scale-105"
          onClick={() => setActiveView('structure')}
        >
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Layout className="w-5 h-5 mr-2 text-blue-400" />
              Structure Builder
            </CardTitle>
            <CardDescription className="text-gray-300">
              Create and customize article structures
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white">
              <Layout className="w-4 h-4 mr-2" />
              Open Builder
            </Button>
          </CardContent>
        </Card>

        <Card 
          className="bg-white/5 backdrop-blur-md border-white/10 cursor-pointer transition-all hover:bg-white/10 hover:scale-105"
          onClick={() => setActiveView('shuffling')}
        >
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Shuffle className="w-5 h-5 mr-2 text-orange-400" />
              Smart Shuffling
            </CardTitle>
            <CardDescription className="text-gray-300">
              Automatically vary article structures
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full bg-orange-600 hover:bg-orange-700 text-white">
              <Shuffle className="w-4 h-4 mr-2" />
              Configure Shuffling
            </Button>
          </CardContent>
        </Card>

        <Card 
          className="bg-white/5 backdrop-blur-md border-white/10 cursor-pointer transition-all hover:bg-white/10 hover:scale-105"
          onClick={() => setActiveView('generator')}
        >
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Wand2 className="w-5 h-5 mr-2 text-purple-400" />
              Content Generator
            </CardTitle>
            <CardDescription className="text-gray-300">
              Generate content using AI
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white">
              <Wand2 className="w-4 h-4 mr-2" />
              Start Generating
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Statistics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {statsData.map((stat, index) => (
          <Card key={index} className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-300">{stat.title}</p>
                  <p className="text-2xl font-bold text-white">{stat.value}</p>
                  <p className="text-xs text-gray-400">{stat.description}</p>
                </div>
                <stat.icon className="w-8 h-8 text-gray-400" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Templates and Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Templates */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <FileText className="w-5 h-5 mr-2" />
              Recent Templates
            </CardTitle>
            <CardDescription className="text-gray-300">
              Your most recently used templates
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {templateCards.map((template, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10">
                <div className="flex-1">
                  <h4 className="text-white font-medium">{template.title}</h4>
                  <p className="text-sm text-gray-300">{template.description}</p>
                  <p className="text-xs text-gray-400">Last used: {template.lastUsed}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs px-2 py-1 bg-green-500/20 text-green-400 rounded">
                    {template.status}
                  </span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Clock className="w-5 h-5 mr-2" />
              Recent Activity
            </CardTitle>
            <CardDescription className="text-gray-300">
              Latest actions and updates
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {recentActivity.map((activity, index) => (
              <div key={index} className="flex items-center space-x-3 p-3 bg-white/5 rounded-lg border border-white/10">
                <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-white text-sm">{activity.action}</p>
                  <p className="text-gray-300 text-xs">{activity.template}</p>
                </div>
                <span className="text-xs text-gray-400">{activity.time}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );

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
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <Wand2 className="w-5 h-5 mr-2" />
                  Content Generator
                </CardTitle>
                <CardDescription className="text-gray-300">
                  Generate content using your configured templates and structures
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                <div className="text-center py-12">
                  <Wand2 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-white mb-2">Content Generation</h3>
                  <p className="text-gray-300 mb-6">Start generating content with your configured strategy</p>
                  <Button className="bg-purple-600 hover:bg-purple-700 text-white">
                    <Plus className="w-4 h-4 mr-2" />
                    Generate New Content
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        );
      
      default:
        return renderOverviewContent();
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
