import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { 
  Bot, 
  Key, 
  Settings, 
  Activity, 
  Zap, 
  Youtube, 
  Brain,
  Image,
  MessageSquare,
  BarChart3,
  CheckCircle,
  AlertCircle,
  Plus
} from 'lucide-react';
import { UserYouTubeApiKeyManager } from '@/components/admin/youtube/UserYouTubeApiKeyManager';

interface IntegrationService {
  id: string;
  name: string;
  description: string;
  icon: React.ComponentType<any>;
  status: 'connected' | 'disconnected' | 'error';
  category: 'video' | 'ai' | 'content' | 'analytics';
  features: string[];
}

const integrationServices: IntegrationService[] = [
  {
    id: 'youtube',
    name: 'YouTube Data API',
    description: 'Monitor channels and extract video content for article generation',
    icon: Youtube,
    status: 'connected',
    category: 'video',
    features: ['Channel monitoring', 'Video analysis', 'Transcript extraction', 'Metadata retrieval']
  },
  {
    id: 'openai',
    name: 'OpenAI GPT',
    description: 'Generate high-quality content using GPT models',
    icon: Brain,
    status: 'connected',
    category: 'ai',
    features: ['Article generation', 'Content enhancement', 'Summarization', 'Translation']
  },
  {
    id: 'dalle',
    name: 'DALL-E 3',
    description: 'Generate custom banners and images for articles',
    icon: Image,
    status: 'connected',
    category: 'ai',
    features: ['Banner generation', 'Image creation', 'Visual content', 'Custom graphics']
  },
  {
    id: 'claude',
    name: 'Anthropic Claude',
    description: 'Advanced AI assistant for content analysis and generation',
    icon: MessageSquare,
    status: 'disconnected',
    category: 'ai',
    features: ['Content analysis', 'Long-form writing', 'Research assistance', 'Code generation']
  },
  {
    id: 'analytics',
    name: 'Content Analytics',
    description: 'Track performance and optimize content strategy',
    icon: BarChart3,
    status: 'connected',
    category: 'analytics',
    features: ['Performance tracking', 'Engagement metrics', 'ROI analysis', 'Growth insights']
  }
];

export default function AIToolsIntegrationPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-400" />;
      default:
        return <AlertCircle className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected':
        return 'bg-green-500/20 text-green-300 border-green-500/40';
      case 'error':
        return 'bg-red-500/20 text-red-300 border-red-500/40';
      default:
        return 'bg-gray-500/20 text-gray-300 border-gray-500/40';
    }
  };

  const filteredServices = selectedCategory === 'all' 
    ? integrationServices 
    : integrationServices.filter(service => service.category === selectedCategory);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2 flex items-center">
            <Bot className="w-8 h-8 mr-3" />
            AI Tools Integration
          </h1>
          <p className="text-gray-300 text-lg">
            Connect and manage your AI tools and external services to power your content automation
          </p>
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="bg-white/10 border-white/20">
            <TabsTrigger value="overview" className="text-white data-[state=active]:bg-white/20">
              <Settings className="w-4 h-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="youtube" className="text-white data-[state=active]:bg-white/20">
              <Youtube className="w-4 h-4 mr-2" />
              YouTube API
            </TabsTrigger>
            <TabsTrigger value="api-keys" className="text-white data-[state=active]:bg-white/20">
              <Key className="w-4 h-4 mr-2" />
              API Keys
            </TabsTrigger>
            <TabsTrigger value="usage" className="text-white data-[state=active]:bg-white/20">
              <Activity className="w-4 h-4 mr-2" />
              Usage & Analytics
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-400 text-sm">Connected Services</p>
                      <p className="text-3xl font-bold text-white">
                        {integrationServices.filter(s => s.status === 'connected').length}
                      </p>
                    </div>
                    <Zap className="w-8 h-8 text-blue-400" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-400 text-sm">AI Models</p>
                      <p className="text-3xl font-bold text-white">
                        {integrationServices.filter(s => s.category === 'ai').length}
                      </p>
                    </div>
                    <Brain className="w-8 h-8 text-purple-400" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-400 text-sm">Monthly Usage</p>
                      <p className="text-3xl font-bold text-white">24.5K</p>
                    </div>
                    <Activity className="w-8 h-8 text-green-400" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-400 text-sm">Cost Savings</p>
                      <p className="text-3xl font-bold text-white">$127</p>
                    </div>
                    <BarChart3 className="w-8 h-8 text-yellow-400" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Category Filter */}
            <div className="flex flex-wrap gap-2 mb-6">
              <Button
                variant={selectedCategory === 'all' ? 'default' : 'outline'}
                onClick={() => setSelectedCategory('all')}
                size="sm"
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                All Services
              </Button>
              <Button
                variant={selectedCategory === 'video' ? 'default' : 'outline'}
                onClick={() => setSelectedCategory('video')}
                size="sm"
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                Video
              </Button>
              <Button
                variant={selectedCategory === 'ai' ? 'default' : 'outline'}
                onClick={() => setSelectedCategory('ai')}
                size="sm"
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                AI Models
              </Button>
              <Button
                variant={selectedCategory === 'content' ? 'default' : 'outline'}
                onClick={() => setSelectedCategory('content')}
                size="sm"
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                Content
              </Button>
              <Button
                variant={selectedCategory === 'analytics' ? 'default' : 'outline'}
                onClick={() => setSelectedCategory('analytics')}
                size="sm"
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                Analytics
              </Button>
            </div>

            {/* Services Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filteredServices.map((service) => {
                const IconComponent = service.icon;
                return (
                  <Card key={service.id} className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-colors">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="p-3 bg-blue-500/20 rounded-lg">
                            <IconComponent className="w-6 h-6 text-blue-400" />
                          </div>
                          <div>
                            <CardTitle className="text-white text-lg">{service.name}</CardTitle>
                            <CardDescription className="text-gray-400">
                              {service.description}
                            </CardDescription>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {getStatusIcon(service.status)}
                          <Badge variant="outline" className={getStatusColor(service.status)}>
                            {service.status}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div>
                          <h4 className="text-white font-medium mb-2">Features:</h4>
                          <div className="flex flex-wrap gap-2">
                            {service.features.map((feature) => (
                              <Badge key={feature} variant="secondary" className="bg-white/10 text-gray-300">
                                {feature}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="bg-white/5 border-white/20 text-white hover:bg-white/10"
                          >
                            <Settings className="w-4 h-4 mr-2" />
                            Configure
                          </Button>
                          {service.status === 'disconnected' && (
                            <Button
                              size="sm"
                              className="bg-blue-600 hover:bg-blue-700"
                            >
                              <Plus className="w-4 h-4 mr-2" />
                              Connect
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="youtube">
            <UserYouTubeApiKeyManager />
          </TabsContent>

          <TabsContent value="api-keys">
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white">API Key Management</CardTitle>
                <CardDescription className="text-gray-300">
                  Manage all your API keys for different services in one place
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <Key className="w-16 h-16 text-gray-500 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-white mb-2">API Key Management</h3>
                  <p className="text-gray-400 mb-6">
                    Centralized API key management coming soon. For now, manage YouTube keys in the YouTube tab.
                  </p>
                  <Button className="bg-blue-600 hover:bg-blue-700">
                    <Plus className="w-4 h-4 mr-2" />
                    Add API Key
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="usage">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">Usage Analytics</CardTitle>
                  <CardDescription className="text-gray-300">
                    Track your API usage and costs across all services
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8">
                    <BarChart3 className="w-12 h-12 text-gray-500 mx-auto mb-3" />
                    <p className="text-gray-400">Usage analytics coming soon</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">Cost Optimization</CardTitle>
                  <CardDescription className="text-gray-300">
                    Monitor spending and optimize API usage costs
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8">
                    <Activity className="w-12 h-12 text-gray-500 mx-auto mb-3" />
                    <p className="text-gray-400">Cost optimization tools coming soon</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}