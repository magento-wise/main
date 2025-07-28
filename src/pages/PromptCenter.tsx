
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MessageSquare, Plus, Settings } from 'lucide-react';

const PromptCenter = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center">
            <MessageSquare className="w-8 h-8 mr-3 text-blue-400" />
            Prompt Center
          </h1>
          <p className="text-gray-300">
            Manage and customize AI prompts for content generation
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <MessageSquare className="w-5 h-5 mr-2" />
                Article Prompts
              </CardTitle>
              <CardDescription className="text-gray-300">
                Customize prompts for article generation
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full">
                <Plus className="w-4 h-4 mr-2" />
                Create New Prompt
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Settings className="w-5 h-5 mr-2" />
                Banner Prompts
              </CardTitle>
              <CardDescription className="text-gray-300">
                Configure AI banner generation prompts
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" variant="outline">
                <Settings className="w-4 h-4 mr-2" />
                Configure
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <MessageSquare className="w-5 h-5 mr-2" />
                Prompt Hierarchy
              </CardTitle>
              <CardDescription className="text-gray-300">
                Manage prompt priority system
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" variant="outline">
                <Settings className="w-4 h-4 mr-2" />
                View Hierarchy
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default PromptCenter;
