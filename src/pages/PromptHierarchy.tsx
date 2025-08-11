import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import AppSidebar from '@/components/AppSidebar';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import DeveloperOnlyFeature from '@/components/social/DeveloperOnlyFeature';
import { 
  Crown, 
  AlertTriangle, 
  CheckCircle, 
  Users, 
  Settings, 
  FileText,
  ArrowDown,
  Zap,
  Target,
  MessageSquare
} from 'lucide-react';

const PromptHierarchy = () => {
  return (
    <DeveloperOnlyFeature>
      <div className="min-h-screen bg-gradient-to-br from-black via-slate-800 to-slate-400">
        <SidebarProvider>
          <div className="min-h-screen flex w-full bg-transparent">
            <AppSidebar />
            <SidebarInset className="flex-1 flex flex-col bg-transparent">
              <main className="flex-1 overflow-auto p-6 bg-transparent">
                <div className="max-w-6xl mx-auto space-y-6">
                  {/* Header */}
                  <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold text-white mb-3">
                      Prompt Hierarchy System
                    </h1>
                    <p className="text-xl text-gray-300 mb-2">
                      Authorization & Priority Management for Content Generation
                    </p>
                    <Badge variant="outline" className="text-purple-300 border-purple-300">
                      Developer Documentation
                    </Badge>
                  </div>

                  {/* Critical Rule */}
                  <Alert className="bg-red-500/10 border-red-500/20">
                    <Crown className="h-4 w-4 text-red-400" />
                    <AlertDescription className="text-red-200 font-medium">
                      <strong>Critical Rule:</strong> User preferences ALWAYS override platform defaults and general guidelines
                    </AlertDescription>
                  </Alert>

                  {/* Priority Levels */}
                  <div className="grid gap-6">
                    
                    {/* Level 1: User Preferences */}
                    <Card className="bg-red-500/10 backdrop-blur-md border-red-500/20 bg-black/20">
                      <CardHeader>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
                            <span className="text-white font-bold text-sm">1</span>
                          </div>
                          <div>
                            <CardTitle className="text-red-300 text-xl">
                              🔴 User Preferences (HIGHEST PRIORITY)
                            </CardTitle>
                            <CardDescription className="text-red-200">
                              Must be followed even if conflicting with platform rules
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid md:grid-cols-2 gap-4">
                          <div className="space-y-3">
                            <h4 className="text-red-300 font-semibold flex items-center gap-2">
                              <MessageSquare className="w-4 h-4" />
                              Custom Instructions
                            </h4>
                            <div className="text-red-200 text-sm space-y-1">
                              <p>• Free Prompt from Content Strategy Wizard</p>
                              <p>• User's custom content instructions</p>
                              <p>• Brand-specific terminology and phrases</p>
                              <p>• Custom CTAs and formatting requirements</p>
                            </div>
                          </div>
                          
                          <div className="space-y-3">
                            <h4 className="text-red-300 font-semibold flex items-center gap-2">
                              <Settings className="w-4 h-4" />
                              Strategy Settings
                            </h4>
                            <div className="text-red-200 text-sm space-y-1">
                              <p>• Speaker Attribution preference</p>
                              <p>• Word Count requirements</p>
                              <p>• Language selection</p>
                              <p>• Content Depth & Communication Style</p>
                              <p>• Content Goals & Campaign Strategy</p>
                            </div>
                          </div>
                        </div>
                        
                        <div className="bg-red-500/20 p-4 rounded-lg">
                          <p className="text-red-200 text-sm">
                            <strong>Storage:</strong> Saved in <code>customers.strategy_settings</code> table, 
                            linked to user via <code>user_id</code>
                          </p>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Arrow Down */}
                    <div className="flex justify-center">
                      <ArrowDown className="w-6 h-6 text-gray-400" />
                    </div>

                    {/* Level 2: Platform Defaults */}
                    <Card className="bg-yellow-500/10 backdrop-blur-md border-yellow-500/20 bg-black/20">
                      <CardHeader>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center">
                            <span className="text-white font-bold text-sm">2</span>
                          </div>
                          <div>
                            <CardTitle className="text-yellow-300 text-xl">
                              🟡 Platform Defaults (MEDIUM PRIORITY)
                            </CardTitle>
                            <CardDescription className="text-yellow-200">
                              Apply only where user hasn't specified preferences
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid md:grid-cols-2 gap-4">
                          <div className="space-y-3">
                            <h4 className="text-yellow-300 font-semibold flex items-center gap-2">
                              <Target className="w-4 h-4" />
                              Business Rules
                            </h4>
                            <div className="text-yellow-200 text-sm space-y-1">
                              <p>• Core forbidden actions</p>
                              <p>• Quality standards</p>
                              <p>• Branding guidelines</p>
                              <p>• IP protection rules</p>
                            </div>
                          </div>
                          
                          <div className="space-y-3">
                            <h4 className="text-yellow-300 font-semibold flex items-center gap-2">
                              <Zap className="w-4 h-4" />
                              Technical Standards
                            </h4>
                            <div className="text-yellow-200 text-sm space-y-1">
                              <p>• SEO optimization requirements</p>
                              <p>• Content structure requirements</p>
                              <p>• Minimum word count (1500)</p>
                              <p>• Heading hierarchy standards</p>
                            </div>
                          </div>
                        </div>

                        <div className="bg-yellow-500/20 p-4 rounded-lg">
                          <p className="text-yellow-200 text-sm">
                            <strong>Management:</strong> Configured in <code>platform-defaults.ts</code> and 
                            can be overridden via <code>owner_config.global_settings</code>
                          </p>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Arrow Down */}
                    <div className="flex justify-center">
                      <ArrowDown className="w-6 h-6 text-gray-400" />
                    </div>

                    {/* Level 3: General Guidelines */}
                    <Card className="bg-green-500/10 backdrop-blur-md border-green-500/20 bg-black/20">
                      <CardHeader>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                            <span className="text-white font-bold text-sm">3</span>
                          </div>
                          <div>
                            <CardTitle className="text-green-300 text-xl">
                              🟢 General Guidelines (LOWEST PRIORITY)
                            </CardTitle>
                            <CardDescription className="text-green-200">
                              Fallback for anything not specified above
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid md:grid-cols-2 gap-4">
                          <div className="space-y-3">
                            <h4 className="text-green-300 font-semibold">Content Quality</h4>
                            <div className="text-green-200 text-sm space-y-1">
                              <p>• Original and well-researched content</p>
                              <p>• Professional writing standards</p>
                              <p>• Scannable content structure</p>
                              <p>• Relevant examples and case studies</p>
                            </div>
                          </div>
                          
                          <div className="space-y-3">
                            <h4 className="text-green-300 font-semibold">Audience Engagement</h4>
                            <div className="text-green-200 text-sm space-y-1">
                              <p>• Appropriate tone and language level</p>
                              <p>• Clear calls-to-action</p>
                              <p>• Optimized for web reading</p>
                              <p>• Mobile reading experience</p>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <Separator className="bg-white/10" />

                  {/* Conflict Resolution */}
                  <Card className="bg-white/5 backdrop-blur-md border-white/10 bg-black/30">
                    <CardHeader>
                      <CardTitle className="text-white flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5 text-orange-400" />
                        Conflict Resolution Process
                      </CardTitle>
                      <CardDescription className="text-gray-300">
                        How the system handles conflicts between different priority levels
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <h4 className="text-orange-300 font-semibold">1. Detection</h4>
                          <p className="text-gray-300 text-sm">
                            System automatically detects conflicts between user settings and platform defaults
                          </p>
                        </div>
                        
                        <div className="space-y-2">
                          <h4 className="text-orange-300 font-semibold">2. Resolution</h4>
                          <p className="text-gray-300 text-sm">
                            User preferences automatically win over platform defaults
                          </p>
                        </div>
                        
                        <div className="space-y-2">
                          <h4 className="text-orange-300 font-semibold">3. Documentation</h4>
                          <p className="text-gray-300 text-sm">
                            All conflicts and resolutions are logged for quality control
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Implementation Details */}
                  <Card className="bg-white/5 backdrop-blur-md border-white/10 bg-black/30">
                    <CardHeader>
                      <CardTitle className="text-white flex items-center gap-2">
                        <FileText className="w-5 h-5 text-blue-400" />
                        Implementation Details
                      </CardTitle>
                      <CardDescription className="text-gray-300">
                        Technical implementation of the hierarchy system
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid md:grid-cols-2 gap-6">
                        <div className="space-y-3">
                          <h4 className="text-blue-300 font-semibold">Key Files</h4>
                          <div className="text-gray-300 text-sm space-y-1 font-mono">
                            <p>• hierarchical-builder.ts</p>
                            <p>• user-overrides.ts</p>
                            <p>• platform-defaults.ts</p>
                            <p>• prompt-system/integration.ts</p>
                          </div>
                        </div>
                        
                        <div className="space-y-3">
                          <h4 className="text-blue-300 font-semibold">Database Tables</h4>
                          <div className="text-gray-300 text-sm space-y-1 font-mono">
                            <p>• customers.strategy_settings</p>
                            <p>• owner_config.global_settings</p>
                            <p>• developer_accounts</p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-blue-500/20 p-4 rounded-lg">
                        <h5 className="text-blue-300 font-semibold mb-2">Quality Score Calculation</h5>
                        <div className="text-blue-200 text-sm space-y-1">
                          <p>• Settings Completeness: 20%</p>
                          <p>• Conflict Resolution: 20%</p>
                          <p>• Strategic Alignment: 25%</p>
                          <p>• Content Structure: 20%</p>
                          <p>• SEO Optimization: 15%</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Usage Examples */}
                  <Card className="bg-white/5 backdrop-blur-md border-white/10 bg-black/30">
                    <CardHeader>
                      <CardTitle className="text-white flex items-center gap-2">
                        <CheckCircle className="w-5 h-5 text-green-400" />
                        Real-World Examples
                      </CardTitle>
                      <CardDescription className="text-gray-300">
                        Examples of how the hierarchy works in practice
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-4">
                        <div className="bg-green-500/20 p-4 rounded-lg">
                          <h5 className="text-green-300 font-semibold mb-2">Example 1: Language Override</h5>
                          <p className="text-green-200 text-sm">
                            Platform default: English | User setting: Hebrew → <strong>Result: Hebrew</strong>
                          </p>
                        </div>

                        <div className="bg-green-500/20 p-4 rounded-lg">
                          <h5 className="text-green-300 font-semibold mb-2">Example 2: Custom Instructions</h5>
                          <p className="text-green-200 text-sm">
                            User adds: "Include CTA to visit ygl.co.il" → <strong>Result: Always included regardless of platform defaults</strong>
                          </p>
                        </div>

                        <div className="bg-green-500/20 p-4 rounded-lg">
                          <h5 className="text-green-300 font-semibold mb-2">Example 3: Word Count</h5>
                          <p className="text-green-200 text-sm">
                            Platform default: 1500 words | User request: 800 words → <strong>Result: 800 words</strong>
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </main>
            </SidebarInset>
          </div>
        </SidebarProvider>
      </div>
    </DeveloperOnlyFeature>
  );
};

export default PromptHierarchy;