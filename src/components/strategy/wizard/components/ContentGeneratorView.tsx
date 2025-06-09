
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Wand2, Plus } from 'lucide-react';

const ContentGeneratorView: React.FC = () => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Wand2 className="w-5 h-5 mr-2" />
          Content Generator
        </CardTitle>
        <CardDescription className="text-gray-300">
          Generate content using your configured templates and structures
        </CardDescription>
      </CardHeader>
      <CardContent className="p-6">
        <div className="text-center py-12">
          <Wand2 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">Content Generation</h3>
          <p className="text-gray-300 mb-6">Start generating content with your configured strategy</p>
          <Button className="bg-purple-600 hover:bg-purple-700 text-white">
            <Plus className="w-4 h-4 mr-2" />
            Generate New Content
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default ContentGeneratorView;
