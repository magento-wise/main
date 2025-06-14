
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/AppSidebar';
import { Share2, BarChart3, Calendar, Zap } from 'lucide-react';
import DeveloperOnlyFeature from '@/components/social/DeveloperOnlyFeature';
import SocialMediaIntegrations from '@/components/social/SocialMediaIntegrations';

const SocialMedia = () => {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AppSidebar />
        
        <div className="flex-1 flex flex-col">
          <header className="h-16 border-b border-white/10 bg-slate-900/50 backdrop-blur-md flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-white hover:bg-white/10" />
              <div>
                <h1 className="text-2xl font-bold text-white">Social Media Hub</h1>
                <p className="text-sm text-gray-300">Distribute your content across all platforms</p>
              </div>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" className="bg-white/5 border-white/20 text-white hover:bg-white/10">
                Connect Platform
              </Button>
              <Button className="bg-purple-600 hover:bg-purple-700 text-white">
                Auto-Generate Posts
              </Button>
            </div>
          </header>

          <main className="flex-1 p-6">
            <DeveloperOnlyFeature>
              <div className="space-y-6">
                
                {/* Overview Stats */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <Card className="bg-white/5 backdrop-blur-md border-white/10">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
                          <Share2 className="w-6 h-6 text-blue-400" />
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-white">0</p>
                          <p className="text-sm text-gray-300">Connected Platforms</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-white/5 backdrop-blur-md border-white/10">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
                          <BarChart3 className="w-6 h-6 text-green-400" />
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-white">0</p>
                          <p className="text-sm text-gray-300">Posts This Month</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-white/5 backdrop-blur-md border-white/10">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
                          <Calendar className="w-6 h-6 text-purple-400" />
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-white">0</p>
                          <p className="text-sm text-gray-300">Scheduled Posts</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-white/5 backdrop-blur-md border-white/10">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-orange-500/20 rounded-lg flex items-center justify-center">
                          <Zap className="w-6 h-6 text-orange-400" />
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-white">0</p>
                          <p className="text-sm text-gray-300">Auto-Generated</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Social Media Integrations */}
                <SocialMediaIntegrations />

                {/* Content Distribution Flow */}
                <Card className="bg-white/5 backdrop-blur-md border-white/10">
                  <CardHeader>
                    <CardTitle className="text-white">Content Distribution</CardTitle>
                    <CardDescription className="text-gray-300">
                      Transform your articles into platform-specific posts
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-6">
                      {/* Step 1: Select Article */}
                      <div className="border border-white/10 rounded-lg p-4">
                        <h4 className="font-semibold text-white mb-3">1. Select Article</h4>
                        <div className="bg-white/5 rounded-lg p-4 text-center">
                          <p className="text-gray-400">No articles available yet</p>
                          <Button variant="outline" className="mt-2 bg-white/5 border-white/20 text-white hover:bg-white/10">
                            Import Articles
                          </Button>
                        </div>
                      </div>

                      {/* Step 2: Choose Platforms */}
                      <div className="border border-white/10 rounded-lg p-4">
                        <h4 className="font-semibold text-white mb-3">2. Choose Platforms</h4>
                        <div className="bg-white/5 rounded-lg p-4 text-center">
                          <p className="text-gray-400">Connect platforms above to start distributing content</p>
                        </div>
                      </div>

                      {/* Step 3: Generate Posts */}
                      <div className="border border-white/10 rounded-lg p-4">
                        <h4 className="font-semibold text-white mb-3">3. Generate & Review Posts</h4>
                        <Button 
                          disabled
                          className="bg-gray-600 text-gray-400 cursor-not-allowed"
                        >
                          Generate Platform Posts
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Recent Posts */}
                <Card className="bg-white/5 backdrop-blur-md border-white/10">
                  <CardHeader>
                    <CardTitle className="text-white">Recent Posts</CardTitle>
                    <CardDescription className="text-gray-300">
                      Track your social media activity
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center py-8">
                      <Share2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-400 mb-2">No posts yet</p>
                      <p className="text-sm text-gray-500">Connect platforms and start distributing content to see your posts here</p>
                    </div>
                  </CardContent>
                </Card>

              </div>
            </DeveloperOnlyFeature>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default SocialMedia;
