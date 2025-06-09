
import React from 'react';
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
  CheckCircle
} from 'lucide-react';
import ArticleStructureBuilder from '../components/ArticleStructureBuilder';

interface MainDashboardProps {
  formData: any;
  updateFormData: (updates: any) => void;
}

const MainDashboard: React.FC<MainDashboardProps> = ({ formData, updateFormData }) => {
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

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white mb-2">Content Structure Management</h2>
        <p className="text-gray-300 mb-6">Manage your content templates and generation workflow</p>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-3 bg-white/10">
          <TabsTrigger value="overview" className="text-white data-[state=active]:bg-purple-600">
            Structure Builder
          </TabsTrigger>
          <TabsTrigger value="shuffling" className="text-white data-[state=active]:bg-purple-600">
            Smart Shuffling
          </TabsTrigger>
          <TabsTrigger value="generator" className="text-white data-[state=active]:bg-purple-600">
            Content Generator
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-6">
          <ArticleStructureBuilder />
        </TabsContent>

        <TabsContent value="shuffling" className="mt-6">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Shuffle className="w-5 h-5 mr-2" />
                Smart Shuffling
              </CardTitle>
              <CardDescription className="text-gray-300">
                Intelligently reorganize and optimize your content structure
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <div className="text-center py-12">
                <Shuffle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">Smart Shuffling Tools</h3>
                <p className="text-gray-300 mb-6">Coming soon - Advanced content restructuring capabilities</p>
                <Button className="bg-orange-600 hover:bg-orange-700 text-white">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Shuffling Rule
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="generator" className="mt-6">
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
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default MainDashboard;
