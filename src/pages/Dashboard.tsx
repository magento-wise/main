import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TrendingUp, FileText, Globe, Calendar, Settings, Eye, Edit, Trash2, Youtube } from 'lucide-react';
import ChannelManager from '@/components/ChannelManager';

const Dashboard = () => {
  // Demo data
  const stats = {
    totalPosts: 24,
    monthlyViews: 12500,
    searchRankings: 8,
    activeSources: 5
  };

  // Generate a valid UUID for demo purposes (in a real app, this would come from auth)
  const demoCustomerId = '550e8400-e29b-41d4-a716-446655440000';

  const recentPosts = [
    {
      id: 1,
      title: "Latest AI Trends Reshaping Marketing in 2024",
      status: "Published",
      publishDate: "2024-01-15",
      views: 1250,
      source: "AI Marketing Weekly"
    },
    {
      id: 2,
      title: "How Machine Learning is Transforming Customer Service",
      status: "Published", 
      publishDate: "2024-01-12",
      views: 890,
      source: "Tech Innovation Hub"
    },
    {
      id: 3,
      title: "The Future of Automated Content Creation",
      status: "Draft",
      publishDate: "2024-01-18",
      views: 0,
      source: "Content Creator's Guide"
    },
    {
      id: 4,
      title: "SEO Strategies for AI-Generated Content",
      status: "Scheduled",
      publishDate: "2024-01-20",
      views: 0,
      source: "SEO Master Class"
    }
  ];

  const sources = [
    {
      name: "AI Marketing Weekly",
      category: "Marketing",
      status: "Active",
      lastSync: "2 hours ago",
      postsGenerated: 8
    },
    {
      name: "Tech Innovation Hub", 
      category: "Technology",
      status: "Active",
      lastSync: "5 hours ago",
      postsGenerated: 6
    },
    {
      name: "SEO Master Class",
      category: "SEO",
      status: "Active", 
      lastSync: "1 day ago",
      postsGenerated: 4
    },
    {
      name: "Content Creator's Guide",
      category: "Content",
      status: "Paused",
      lastSync: "3 days ago",
      postsGenerated: 6
    }
  ];

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      'Published': 'bg-green-500/20 text-green-400 border-green-500/30',
      'Draft': 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      'Scheduled': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      'Active': 'bg-green-500/20 text-green-400 border-green-500/30',
      'Paused': 'bg-gray-500/20 text-gray-400 border-gray-500/30'
    };
    
    return <Badge variant="outline" className={variants[status] || ''}>{status}</Badge>;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">Dashboard</h1>
            <p className="text-gray-300">Welcome back to MagazineCraft</p>
          </div>
          <Button className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600">
            <Settings className="w-4 h-4 mr-2" />
            Settings
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">Total Posts</CardTitle>
              <FileText className="h-4 w-4 text-blue-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{stats.totalPosts}</div>
              <p className="text-xs text-green-400">+3 this month</p>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">Monthly Views</CardTitle>
              <Eye className="h-4 w-4 text-green-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{stats.monthlyViews.toLocaleString()}</div>
              <p className="text-xs text-green-400">+12% from last month</p>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">Top Rankings</CardTitle>
              <TrendingUp className="h-4 w-4 text-yellow-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{stats.searchRankings}</div>
              <p className="text-xs text-green-400">keywords in top 10</p>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">Active Sources</CardTitle>
              <Globe className="h-4 w-4 text-purple-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{stats.activeSources}</div>
              <p className="text-xs text-gray-400">YouTube channels</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="posts" className="space-y-6">
          <TabsList className="bg-white/10 backdrop-blur-md border-white/20">
            <TabsTrigger value="posts" className="text-white data-[state=active]:bg-white/20">Recent Posts</TabsTrigger>
            <TabsTrigger value="channels" className="text-white data-[state=active]:bg-white/20">
              <Youtube className="w-4 h-4 mr-2" />
              YouTube Channels
            </TabsTrigger>
            <TabsTrigger value="sources" className="text-white data-[state=active]:bg-white/20">Content Sources</TabsTrigger>
            <TabsTrigger value="analytics" className="text-white data-[state=active]:bg-white/20">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="posts">
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white">Recent Posts</CardTitle>
                <CardDescription className="text-gray-300">Your latest AI-generated content</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-white">Title</TableHead>
                      <TableHead className="text-white">Status</TableHead>
                      <TableHead className="text-white">Publish Date</TableHead>
                      <TableHead className="text-white">Views</TableHead>
                      <TableHead className="text-white">Source</TableHead>
                      <TableHead className="text-white">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentPosts.map((post) => (
                      <TableRow key={post.id}>
                        <TableCell className="text-white font-medium">{post.title}</TableCell>
                        <TableCell>{getStatusBadge(post.status)}</TableCell>
                        <TableCell className="text-gray-300">{post.publishDate}</TableCell>
                        <TableCell className="text-gray-300">{post.views.toLocaleString()}</TableCell>
                        <TableCell className="text-gray-300">{post.source}</TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button size="sm" variant="ghost" className="text-blue-400 hover:text-blue-300">
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button size="sm" variant="ghost" className="text-green-400 hover:text-green-300">
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button size="sm" variant="ghost" className="text-red-400 hover:text-red-300">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="channels">
            <div className="space-y-6">
              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">YouTube Channel Management</CardTitle>
                  <CardDescription className="text-gray-300">Add and manage your YouTube channels for content generation</CardDescription>
                </CardHeader>
              </Card>
              
              <ChannelManager customerId={demoCustomerId} />
            </div>
          </TabsContent>

          <TabsContent value="sources">
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white">Content Sources</CardTitle>
                <CardDescription className="text-gray-300">YouTube channels feeding your blog</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-white">Source Name</TableHead>
                      <TableHead className="text-white">Category</TableHead>
                      <TableHead className="text-white">Status</TableHead>
                      <TableHead className="text-white">Last Sync</TableHead>
                      <TableHead className="text-white">Posts Generated</TableHead>
                      <TableHead className="text-white">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sources.map((source, index) => (
                      <TableRow key={index}>
                        <TableCell className="text-white font-medium">{source.name}</TableCell>
                        <TableCell className="text-gray-300">{source.category}</TableCell>
                        <TableCell>{getStatusBadge(source.status)}</TableCell>
                        <TableCell className="text-gray-300">{source.lastSync}</TableCell>
                        <TableCell className="text-gray-300">{source.postsGenerated}</TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button size="sm" variant="ghost" className="text-green-400 hover:text-green-300">
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button size="sm" variant="ghost" className="text-red-400 hover:text-red-300">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics">
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">Performance Overview</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-300">Average Time on Page</span>
                    <span className="text-white font-semibold">3:24</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-300">Bounce Rate</span>
                    <span className="text-white font-semibold">34%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-300">Organic Traffic Share</span>
                    <span className="text-white font-semibold">68%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-300">Social Shares</span>
                    <span className="text-white font-semibold">245</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">Top Performing Keywords</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-300">AI marketing automation</span>
                    <Badge variant="outline" className="text-green-400 border-green-400/30">#2</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-300">machine learning content</span>
                    <Badge variant="outline" className="text-blue-400 border-blue-400/30">#5</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-300">automated blog generation</span>
                    <Badge variant="outline" className="text-yellow-400 border-yellow-400/30">#8</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-300">SEO content strategy</span>
                    <Badge variant="outline" className="text-purple-400 border-purple-400/30">#12</Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Dashboard;
