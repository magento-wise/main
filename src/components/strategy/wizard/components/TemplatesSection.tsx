
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText } from 'lucide-react';

const TemplatesSection: React.FC = () => {
  // For new users, show empty state or onboarding templates
  const templateCards = [
    {
      title: "Getting Started Template",
      description: "Basic template to help you create your first content",
      lastUsed: "Never used",
      status: "Available"
    },
    {
      title: "YouTube Video Analysis", 
      description: "Template for analyzing YouTube video content",
      lastUsed: "Never used",
      status: "Available"
    },
    {
      title: "Content Strategy",
      description: "Template for developing content strategies",
      lastUsed: "Never used", 
      status: "Available"
    }
  ];

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <FileText className="w-5 h-5 mr-2" />
          Available Templates
        </CardTitle>
        <CardDescription className="text-gray-300">
          Templates to help you get started with content creation
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {templateCards.map((template, index) => (
          <div key={index} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10">
            <div className="flex-1">
              <h4 className="text-white font-medium">{template.title}</h4>
              <p className="text-sm text-gray-300">{template.description}</p>
              <p className="text-xs text-gray-400">Last used: {template.lastUsed}</p>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-xs px-2 py-1 bg-blue-500/20 text-blue-400 rounded">
                {template.status}
              </span>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

export default TemplatesSection;
