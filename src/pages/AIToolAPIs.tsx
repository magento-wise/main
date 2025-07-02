
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import { Bot, Settings, Key } from 'lucide-react';
import AIIntegrationsSection from '@/components/settings/sections/AIIntegrationsSection';
import { UserApiKeysManager } from '@/components/settings/UserApiKeysManager';

const AIToolAPIs = () => {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AppSidebar />
        
        <div className="flex-1 flex flex-col">
          <header className="h-16 border-b border-white/10 bg-slate-900/50 backdrop-blur-md flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-white hover:bg-white/10" />
              <div>
                <h1 className="text-2xl font-bold text-white">AI Tool APIs</h1>
                <p className="text-sm text-gray-300">Manage your AI service API keys for content generation</p>
              </div>
            </div>
          </header>

          <main className="flex-1 p-6">
            <div className="grid grid-cols-1 gap-6">
              {/* Overview Card */}
              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardHeader>
                  <CardTitle className="text-white flex items-center">
                    <Bot className="w-5 h-5 mr-2" />
                    AI Service Overview
                  </CardTitle>
                  <CardDescription className="text-gray-300">
                    Connect your AI service providers to enable automated content generation, article writing, and other AI-powered features.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 bg-white/5 rounded-lg border border-white/10">
                      <Key className="w-8 h-8 text-blue-400 mb-2" />
                      <h3 className="font-medium text-white mb-1">Content Generation</h3>
                      <p className="text-sm text-gray-400">
                        Your AI APIs will be used for writing articles, generating summaries, and creating content from video transcripts.
                      </p>
                    </div>
                    <div className="p-4 bg-white/5 rounded-lg border border-white/10">
                      <Settings className="w-8 h-8 text-green-400 mb-2" />
                      <h3 className="font-medium text-white mb-1">Smart Processing</h3>
                      <p className="text-sm text-gray-400">
                        AI tools will optimize content structure, SEO keywords, and readability for better engagement.
                      </p>
                    </div>
                    <div className="p-4 bg-white/5 rounded-lg border border-white/10">
                      <Bot className="w-8 h-8 text-purple-400 mb-2" />
                      <h3 className="font-medium text-white mb-1">Automation</h3>
                      <p className="text-sm text-gray-400">
                        Connected APIs enable automated workflows for content creation and publishing processes.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* User Personal API Keys */}
              <UserApiKeysManager />

              {/* AI Integrations Management */}
              <AIIntegrationsSection />
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default AIToolAPIs;
