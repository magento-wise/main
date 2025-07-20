import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Database, 
  Table, 
  Workflow, 
  Settings, 
  Bot, 
  Mail, 
  Shield, 
  CreditCard, 
  BarChart3,
  FileText,
  Clock,
  Zap
} from 'lucide-react';

const DatabaseDocumentation = () => {
  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Database className="h-8 w-8" />
            Database Schema & Workflow Overview
          </h2>
          <p className="text-muted-foreground">
            Complete documentation of all tables, functions, and workflows in the system
          </p>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="tables">Tables</TabsTrigger>
          <TabsTrigger value="workflows">Workflows</TabsTrigger>
          <TabsTrigger value="functions">Functions</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Tables</CardTitle>
                <Table className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">45+</div>
                <p className="text-xs text-muted-foreground">Across 11 major categories</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Database Functions</CardTitle>
                <Zap className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">40+</div>
                <p className="text-xs text-muted-foreground">Triggers, utilities, and validators</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Edge Functions</CardTitle>
                <Bot className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">25+</div>
                <p className="text-xs text-muted-foreground">API integrations and processing</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Cron Jobs</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">3</div>
                <p className="text-xs text-muted-foreground">Scheduled system tasks</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>System Categories</CardTitle>
                <CardDescription>Main functional areas of the database</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  <span className="text-sm">User Management & Authentication</span>
                </div>
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  <span className="text-sm">Article & Content Management</span>
                </div>
                <div className="flex items-center gap-2">
                  <Bot className="h-4 w-4" />
                  <span className="text-sm">AI Services & Processing</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  <span className="text-sm">Email & Notifications</span>
                </div>
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4" />
                  <span className="text-sm">Analytics & Monitoring</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Critical Dependencies</CardTitle>
                <CardDescription>System health requirements</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">YouTube API Keys</span>
                  <Badge variant="outline">Required</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">OpenAI API</span>
                  <Badge variant="outline">Required</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Database Functions</span>
                  <Badge variant="outline">Critical</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Edge Functions</span>
                  <Badge variant="outline">Critical</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Cron Jobs</span>
                  <Badge variant="outline">Important</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="tables" className="space-y-4">
          <ScrollArea className="h-[600px]">
            <div className="space-y-6">
              {/* User Management */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-5 w-5" />
                    User Management & Authentication
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-2 text-sm">
                    <div className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono">profiles</span>
                      <Badge variant="secondary">User profile information</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono">customers</span>
                      <Badge variant="secondary">Customer business data</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono">owner_config</span>
                      <Badge variant="secondary">System owner configuration</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono">user_privileges</span>
                      <Badge variant="secondary">User permission system</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono">developer_accounts</span>
                      <Badge variant="secondary">Developer access management</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* YouTube & Channel Management */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Database className="h-5 w-5" />
                    YouTube & Channel Management
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-2 text-sm">
                    <div className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono">youtube_channels</span>
                      <Badge variant="secondary">Channel info & metadata</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono">channel_preferences</span>
                      <Badge variant="secondary">User channel settings</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono">user_api_keys</span>
                      <Badge variant="secondary">Unified API key storage</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono">api_key_validations</span>
                      <Badge variant="secondary">API key validation tracking</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono">youtube_duration_settings</span>
                      <Badge variant="secondary">Video duration filtering</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Article & Content Management */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Article & Content Management
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-2 text-sm">
                    <div className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono">videos</span>
                      <Badge variant="secondary">Video metadata & transcripts</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono">article_previews</span>
                      <Badge variant="secondary">Generated article previews</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono">articles</span>
                      <Badge variant="secondary">Full articles with workflow</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono">article_banners</span>
                      <Badge variant="secondary">Generated banners</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono">content_queue</span>
                      <Badge variant="secondary">Processing queue</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono">publishing_queue</span>
                      <Badge variant="secondary">Publishing workflow</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* AI Services */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bot className="h-5 w-5" />
                    AI Services & Processing
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-2 text-sm">
                    <div className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono">ai_service_usage</span>
                      <Badge variant="secondary">AI consumption tracking</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono">ai_service_pricing</span>
                      <Badge variant="secondary">Cost management</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono">banner_generation_prompts</span>
                      <Badge variant="secondary">Custom banner prompts</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono">platform_default_prompts</span>
                      <Badge variant="secondary">System default prompts</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono">banner_analytics</span>
                      <Badge variant="secondary">Banner generation analytics</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </ScrollArea>
        </TabsContent>

        <TabsContent value="workflows" className="space-y-4">
          <ScrollArea className="h-[600px]">
            <div className="space-y-6">
              {/* YouTube Monitoring Workflow */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Workflow className="h-5 w-5" />
                    YouTube Monitoring Workflow
                  </CardTitle>
                  <CardDescription>From channel setup to article publishing</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 p-3 border rounded-lg">
                      <div className="w-6 h-6 rounded-full bg-blue-500 text-white text-xs flex items-center justify-center font-bold">1</div>
                      <div>
                        <div className="font-medium">Channel Setup</div>
                        <div className="text-sm text-muted-foreground">youtube_channels table populated</div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 p-3 border rounded-lg">
                      <div className="w-6 h-6 rounded-full bg-blue-500 text-white text-xs flex items-center justify-center font-bold">2</div>
                      <div>
                        <div className="font-medium">API Key Validation</div>
                        <div className="text-sm text-muted-foreground">api_key_validations tracking</div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 p-3 border rounded-lg">
                      <div className="w-6 h-6 rounded-full bg-blue-500 text-white text-xs flex items-center justify-center font-bold">3</div>
                      <div>
                        <div className="font-medium">Video Discovery</div>
                        <div className="text-sm text-muted-foreground">videos table populated</div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 p-3 border rounded-lg">
                      <div className="w-6 h-6 rounded-full bg-blue-500 text-white text-xs flex items-center justify-center font-bold">4</div>
                      <div>
                        <div className="font-medium">Preview Generation</div>
                        <div className="text-sm text-muted-foreground">article_previews created</div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 p-3 border rounded-lg">
                      <div className="w-6 h-6 rounded-full bg-blue-500 text-white text-xs flex items-center justify-center font-bold">5</div>
                      <div>
                        <div className="font-medium">User Approval</div>
                        <div className="text-sm text-muted-foreground">Article generation triggered</div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 p-3 border rounded-lg">
                      <div className="w-6 h-6 rounded-full bg-green-500 text-white text-xs flex items-center justify-center font-bold">6</div>
                      <div>
                        <div className="font-medium">Content Creation</div>
                        <div className="text-sm text-muted-foreground">Full workflow to publishing</div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Article Workflow Stages */}
              <Card>
                <CardHeader>
                  <CardTitle>Article Workflow Stages</CardTitle>
                  <CardDescription>Complete article lifecycle management</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 p-2 border rounded text-sm">
                      <Badge variant="outline">Stage 1</Badge>
                      <span>Video Discovery → videos table</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 border rounded text-sm">
                      <Badge variant="outline">Stage 2</Badge>
                      <span>Preview Generation → article_previews (status: pending)</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 border rounded text-sm">
                      <Badge variant="outline">Stage 3</Badge>
                      <span>Preview Approval → Move to articles (workflow_stage: queued_for_generation)</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 border rounded text-sm">
                      <Badge variant="outline">Stage 4</Badge>
                      <span>Article Generation → Content added (workflow_stage: awaiting_final_approval)</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 border rounded text-sm">
                      <Badge variant="outline">Stage 5</Badge>
                      <span>Final Approval → (workflow_stage: awaiting_banner_approval)</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 border rounded text-sm">
                      <Badge variant="outline">Stage 6</Badge>
                      <span>Banner Generation → article_banners created (workflow_stage: publishing)</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 border rounded text-sm">
                      <Badge variant="outline">Stage 7</Badge>
                      <span>Publishing → publishing_queue → WordPress</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </ScrollArea>
        </TabsContent>

        <TabsContent value="functions" className="space-y-4">
          <ScrollArea className="h-[600px]">
            <div className="space-y-6">
              {/* Database Functions */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="h-5 w-5" />
                    Key Database Functions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-2 text-sm">
                    <div className="p-2 border rounded">
                      <div className="font-mono text-sm mb-1">handle_new_user()</div>
                      <div className="text-muted-foreground">Auto-creates profile on signup</div>
                    </div>
                    <div className="p-2 border rounded">
                      <div className="font-mono text-sm mb-1">move_approved_preview_to_generation()</div>
                      <div className="text-muted-foreground">Moves previews to article generation</div>
                    </div>
                    <div className="p-2 border rounded">
                      <div className="font-mono text-sm mb-1">trigger_article_generation()</div>
                      <div className="text-muted-foreground">Triggers article generation process</div>
                    </div>
                    <div className="p-2 border rounded">
                      <div className="font-mono text-sm mb-1">check_user_generation_limits()</div>
                      <div className="text-muted-foreground">Enforces generation limits</div>
                    </div>
                    <div className="p-2 border rounded">
                      <div className="font-mono text-sm mb-1">sync_article_featured_image()</div>
                      <div className="text-muted-foreground">Syncs banner with article</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Edge Functions */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bot className="h-5 w-5" />
                    Critical Edge Functions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-2 text-sm">
                    <div className="p-2 border rounded">
                      <div className="font-mono text-sm mb-1">youtube-monitor</div>
                      <div className="text-muted-foreground">Main monitoring function</div>
                    </div>
                    <div className="p-2 border rounded">
                      <div className="font-mono text-sm mb-1">unified-article-generation</div>
                      <div className="text-muted-foreground">Generates full articles</div>
                    </div>
                    <div className="p-2 border rounded">
                      <div className="font-mono text-sm mb-1">auto-banner-generation</div>
                      <div className="text-muted-foreground">Automated banner creation</div>
                    </div>
                    <div className="p-2 border rounded">
                      <div className="font-mono text-sm mb-1">process-historical-videos</div>
                      <div className="text-muted-foreground">Processes old videos in batches</div>
                    </div>
                    <div className="p-2 border rounded">
                      <div className="font-mono text-sm mb-1">publish-to-wordpress</div>
                      <div className="text-muted-foreground">WordPress publishing</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Cron Jobs */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    Scheduled Jobs
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="p-3 border rounded">
                      <div className="font-medium flex items-center justify-between">
                        <span>Daily API Key Validation</span>
                        <Badge variant="outline">3:00 AM UTC</Badge>
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        Validates all YouTube API keys daily
                      </div>
                    </div>
                    
                    <div className="p-3 border rounded">
                      <div className="font-medium flex items-center justify-between">
                        <span>YouTube Quota Reset</span>
                        <Badge variant="outline">Daily</Badge>
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        Resets daily YouTube API quotas
                      </div>
                    </div>
                    
                    <div className="p-3 border rounded">
                      <div className="font-medium flex items-center justify-between">
                        <span>System Health Check</span>
                        <Badge variant="outline">Hourly</Badge>
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        Updates global monitoring status
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>

      <Card className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950">
        <CardHeader>
          <CardTitle className="text-red-800 dark:text-red-200">⚠️ Missing Pieces Identified</CardTitle>
        </CardHeader>
        <CardContent className="text-red-700 dark:text-red-300">
          <div className="space-y-2 text-sm">
            <div>• <span className="font-mono">article_previews.channel_name</span> - Column missing, causing preview creation failures</div>
            <div>• YouTube Quota Management - Better quota tracking per API key needed</div>
            <div>• Error Recovery - Retry mechanisms for failed processing needed</div>
            <div>• Data Consistency - Regular integrity checks needed</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DatabaseDocumentation;