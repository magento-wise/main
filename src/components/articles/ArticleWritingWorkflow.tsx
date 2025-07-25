import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ArticleEditor from './ArticleEditor';
import { ArticleFilters } from './ArticleFilters';
import ArticleList from './ArticleList';
import { 
  Plus, 
  FileEdit, 
  Search, 
  Filter,
  BookOpen,
  Eye,
  Sparkles,
  Target,
  TrendingUp,
  Clock
} from 'lucide-react';

interface ArticleWritingWorkflowProps {
  customerId: string;
  publishingMode: string;
}

const ArticleWritingWorkflow: React.FC<ArticleWritingWorkflowProps> = ({
  customerId,
  publishingMode
}) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [searchValue, setSearchValue] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [channelFilter, setChannelFilter] = useState('all');
  const [dateRangeFilter, setDateRangeFilter] = useState('all');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [totalArticles, setTotalArticles] = useState(0);
  const [filteredCount, setFilteredCount] = useState(0);
  const [editingArticle, setEditingArticle] = useState(null);
  const [showEditor, setShowEditor] = useState(false);

  const handleRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  const handleNewArticle = () => {
    setEditingArticle(null);
    setShowEditor(true);
    setActiveTab('editor');
  };

  const handleEditArticle = (article) => {
    setEditingArticle(article);
    setShowEditor(true);
    setActiveTab('editor');
  };

  const handleSaveArticle = (article) => {
    setShowEditor(false);
    setEditingArticle(null);
    handleRefresh();
    setActiveTab('articles');
  };

  const handleCancelEdit = () => {
    setShowEditor(false);
    setEditingArticle(null);
    setActiveTab('articles');
  };

  // Mock workflow stats
  const workflowStats = [
    { 
      label: 'Total Articles', 
      value: totalArticles, 
      icon: BookOpen, 
      color: 'blue',
      description: 'All articles in your content library'
    },
    { 
      label: 'In Progress', 
      value: Math.floor(totalArticles * 0.15), 
      icon: Clock, 
      color: 'orange',
      description: 'Articles currently being written'
    },
    { 
      label: 'Published', 
      value: Math.floor(totalArticles * 0.7), 
      icon: TrendingUp, 
      color: 'green',
      description: 'Successfully published articles'
    },
    { 
      label: 'Avg. Quality', 
      value: '8.7/10', 
      icon: Target, 
      color: 'purple',
      description: 'AI-assessed content quality score'
    }
  ];

  const contentCategories = [
    { name: 'How-to Guides', count: Math.floor(totalArticles * 0.3), percentage: 30 },
    { name: 'Industry News', count: Math.floor(totalArticles * 0.25), percentage: 25 },
    { name: 'Case Studies', count: Math.floor(totalArticles * 0.2), percentage: 20 },
    { name: 'Product Reviews', count: Math.floor(totalArticles * 0.15), percentage: 15 },
    { name: 'Opinion Pieces', count: Math.floor(totalArticles * 0.1), percentage: 10 }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Article Writing Workflow</h1>
          <p className="text-gray-300">Create, edit, and manage your content with AI-powered tools</p>
        </div>
        
        <div className="flex items-center gap-3">
          <Button
            onClick={handleNewArticle}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Article
          </Button>
          <Button
            variant="outline"
            className="border-white/20 text-white hover:bg-white/10"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            AI Assistant
          </Button>
        </div>
      </div>

      {/* Workflow Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4 bg-white/5 border-white/10">
          <TabsTrigger value="overview" className="data-[state=active]:bg-white/10">
            <Eye className="w-4 h-4 mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="articles" className="data-[state=active]:bg-white/10">
            <BookOpen className="w-4 h-4 mr-2" />
            Articles
          </TabsTrigger>
          <TabsTrigger value="editor" className="data-[state=active]:bg-white/10">
            <FileEdit className="w-4 h-4 mr-2" />
            Editor
          </TabsTrigger>
          <TabsTrigger value="analytics" className="data-[state=active]:bg-white/10">
            <TrendingUp className="w-4 h-4 mr-2" />
            Analytics
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="mt-6">
          <div className="space-y-6">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {workflowStats.map((stat, index) => {
                const IconComponent = stat.icon;
                return (
                  <Card key={index} className="bg-white/5 backdrop-blur-md border-white/10">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div className={`p-2 rounded-lg bg-${stat.color}-500/20`}>
                          <IconComponent className={`w-5 h-5 text-${stat.color}-400`} />
                        </div>
                        <Badge className={`bg-${stat.color}-500/20 text-${stat.color}-400`}>
                          Active
                        </Badge>
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-2xl font-bold text-white">{stat.value}</h3>
                        <p className="text-sm font-medium text-gray-300">{stat.label}</p>
                        <p className="text-xs text-gray-400">{stat.description}</p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Content Categories */}
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white">Content Categories</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  {contentCategories.map((category, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-white font-medium">{category.name}</span>
                          <span className="text-gray-300 text-sm">{category.count} articles</span>
                        </div>
                        <div className="w-full bg-gray-700 rounded-full h-2">
                          <div 
                            className="bg-gradient-to-r from-blue-500 to-purple-600 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${category.percentage}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Button
                    onClick={handleNewArticle}
                    className="h-16 bg-blue-600 hover:bg-blue-700 text-white flex-col"
                  >
                    <Plus className="w-6 h-6 mb-1" />
                    Create New Article
                  </Button>
                  <Button
                    onClick={() => setActiveTab('articles')}
                    variant="outline"
                    className="h-16 border-white/20 text-white hover:bg-white/10 flex-col"
                  >
                    <Search className="w-6 h-6 mb-1" />
                    Browse Articles
                  </Button>
                  <Button
                    variant="outline"
                    className="h-16 border-white/20 text-white hover:bg-white/10 flex-col"
                  >
                    <Sparkles className="w-6 h-6 mb-1" />
                    AI Content Ideas
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Articles Tab */}
        <TabsContent value="articles" className="mt-6">
          <div className="space-y-6">
            <ArticleFilters
              customerId={customerId}
              onSearchChange={setSearchValue}
              onStatusFilter={setStatusFilter}
              onChannelFilter={setChannelFilter}
              onDateRangeFilter={setDateRangeFilter}
              searchValue={searchValue}
              statusFilter={statusFilter}
              channelFilter={channelFilter}
              dateRangeFilter={dateRangeFilter}
              channels={[]} // You can populate this with actual channel data
              totalArticles={totalArticles}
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
              onTotalCountChange={setTotalArticles}
              onFilteredCountChange={setFilteredCount}
            />
          </div>
        </TabsContent>

        {/* Editor Tab */}
        <TabsContent value="editor" className="mt-6">
          {showEditor || activeTab === 'editor' ? (
            <ArticleEditor
              article={editingArticle}
              onSave={handleSaveArticle}
              onCancel={handleCancelEdit}
              mode={editingArticle ? 'edit' : 'create'}
              customerId={customerId}
            />
          ) : (
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardContent className="p-12 text-center">
                <FileEdit className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No Article Selected</h3>
                <p className="text-gray-300 mb-6">Choose an article to edit or create a new one</p>
                <Button
                  onClick={handleNewArticle}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create New Article
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="mt-6">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-12 text-center">
              <TrendingUp className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Analytics Dashboard</h3>
              <p className="text-gray-300 mb-6">Detailed analytics and performance metrics coming soon</p>
              <Button
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10"
              >
                <Eye className="w-4 h-4 mr-2" />
                View Sample Report
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ArticleWritingWorkflow;