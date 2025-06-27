
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Youtube, 
  FileText, 
  Zap, 
  CheckCircle, 
  Clock, 
  Eye,
  Settings,
  BarChart3
} from 'lucide-react';
import ArticlePreviewManager from './ArticlePreviewManager';
import ArticleGenerationStatus from './ArticleGenerationStatus';
import { ArticleFilters } from './ArticleFilters';
import ArticleList from './ArticleList';

interface ArticleWorkflowManagerProps {
  customerId: string;
  publishingMode: string;
}

const ArticleWorkflowManager = ({ customerId, publishingMode }: ArticleWorkflowManagerProps) => {
  const [activeTab, setActiveTab] = useState('workflow');
  const [searchValue, setSearchValue] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [channelFilter, setChannelFilter] = useState('all');
  const [dateRangeFilter, setDateRangeFilter] = useState('all');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [filteredCount, setFilteredCount] = useState(0);

  const workflowSteps = [
    {
      id: 'source',
      title: 'Content Source',
      description: 'Identify and analyze YouTube content',
      icon: Youtube,
      status: 'active',
      color: 'bg-red-500'
    },
    {
      id: 'preview',
      title: 'Preview',
      description: 'Review and approve before creation',
      icon: Eye,
      status: 'pending',
      color: 'bg-blue-500'
    },
    {
      id: 'generation',
      title: 'Article Creation',
      description: 'Automatic full article generation',
      icon: FileText,
      status: 'upcoming',
      color: 'bg-green-500'
    },
    {
      id: 'enhancement',
      title: 'AI Enhancement',
      description: 'Quality improvement with Claude',
      icon: Zap,
      status: 'upcoming',
      color: 'bg-purple-500'
    },
    {
      id: 'publish',
      title: 'Publishing',
      description: 'Publish to WordPress',
      icon: CheckCircle,
      status: 'upcoming',
      color: 'bg-orange-500'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Workflow Overview */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Settings className="w-5 h-5 text-blue-400" />
            Article Management Workflow
          </CardTitle>
          <CardDescription className="text-gray-300">
            Track your article creation and publishing process
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {workflowSteps.map((step, index) => (
              <div key={step.id} className="relative">
                <div className="flex flex-col items-center space-y-3 p-4 rounded-lg bg-white/5 border border-white/10">
                  <div className={`w-12 h-12 rounded-full ${step.color} flex items-center justify-center`}>
                    <step.icon className="w-6 h-6 text-white" />
                  </div>
                  <div className="text-center">
                    <h3 className="text-white font-medium text-sm">{step.title}</h3>
                    <p className="text-gray-400 text-xs mt-1">{step.description}</p>
                  </div>
                  <Badge 
                    variant={step.status === 'active' ? 'default' : 'secondary'}
                    className={
                      step.status === 'active' 
                        ? 'bg-green-600 text-white' 
                        : step.status === 'pending'
                        ? 'bg-yellow-600 text-white'
                        : 'bg-gray-600 text-white'
                    }
                  >
                    {step.status === 'active' ? 'Active' : 
                     step.status === 'pending' ? 'Pending' : 'Upcoming'}
                  </Badge>
                </div>
                {/* Connector line */}
                {index < workflowSteps.length - 1 && (
                  <div className="hidden md:block absolute top-1/2 left-full w-4 h-px bg-white/20 transform -translate-y-1/2"></div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4 bg-white/10">
          <TabsTrigger value="workflow" className="text-white data-[state=active]:bg-blue-600">
            <Clock className="w-4 h-4 mr-2" />
            Workflow
          </TabsTrigger>
          <TabsTrigger value="preview" className="text-white data-[state=active]:bg-purple-600">
            <Eye className="w-4 h-4 mr-2" />
            Preview
          </TabsTrigger>
          <TabsTrigger value="articles" className="text-white data-[state=active]:bg-green-600">
            <FileText className="w-4 h-4 mr-2" />
            Articles
          </TabsTrigger>
          <TabsTrigger value="analytics" className="text-white data-[state=active]:bg-orange-600">
            <BarChart3 className="w-4 h-4 mr-2" />
            Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="workflow" className="mt-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ArticleGenerationStatus customerId={customerId} />
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white">Quick Statistics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-300">Articles This Week</span>
                    <Badge className="bg-blue-600 text-white">12</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-300">Pending Approval</span>
                    <Badge className="bg-yellow-600 text-white">3</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-300">Published Today</span>
                    <Badge className="bg-green-600 text-white">5</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="preview" className="mt-6">
          <ArticlePreviewManager customerId={customerId} />
        </TabsContent>

        <TabsContent value="articles" className="mt-6">
          <div className="space-y-6">
            <ArticleFilters
              searchValue={searchValue}
              onSearchChange={setSearchValue}
              statusFilter={statusFilter}
              onStatusFilter={setStatusFilter}
              channelFilter={channelFilter}
              onChannelFilter={setChannelFilter}
              dateRangeFilter={dateRangeFilter}
              onDateRangeFilter={setDateRangeFilter}
              channels={[]}
              totalArticles={totalCount}
              filteredCount={filteredCount}
            />
            
            <ArticleList
              customerId={customerId}
              publishingMode={publishingMode}
              searchValue={searchValue}
              statusFilter={statusFilter}
              channelFilter={channelFilter}
              dateRangeFilter={dateRangeFilter}
              refreshTrigger={refreshTrigger}
              onTotalCountChange={setTotalCount}
              onFilteredCountChange={setFilteredCount}
            />
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="mt-6">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Performance Analytics</CardTitle>
              <CardDescription className="text-gray-300">
                Track your performance metrics
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <BarChart3 className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                <p className="text-gray-400 text-lg">Analytics data coming soon</p>
                <p className="text-gray-500 text-sm mt-2">Detailed insights about your article performance</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ArticleWorkflowManager;
