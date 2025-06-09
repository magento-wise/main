
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText } from 'lucide-react';

const TemplatesSection: React.FC = () => {
  const templateCards = [
    {
      title: "Blog Post Template",
      description: "Standard blog post structure with intro, body, and conclusion",
      lastUsed: "2 days ago",
      status: "Active"
    },
    {
      title: "Product Review",
      description: "Template for reviewing products with pros/cons structure",
      lastUsed: "1 week ago", 
      status: "Active"
    },
    {
      title: "Tutorial Guide",
      description: "Step-by-step tutorial template with clear instructions",
      lastUsed: "3 days ago",
      status: "Active"
    }
  ];

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <FileText className="w-5 h-5 mr-2" />
          Recent Templates
        </CardTitle>
        <CardDescription className="text-gray-300">
          Your most recently used templates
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
              <span className="text-xs px-2 py-1 bg-green-500/20 text-green-400 rounded">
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
