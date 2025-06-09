
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Layout, Shuffle, Wand2 } from 'lucide-react';

interface QuickToolsSectionProps {
  onNavigate: (view: 'structure' | 'shuffling' | 'generator') => void;
}

const QuickToolsSection: React.FC<QuickToolsSectionProps> = ({ onNavigate }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <Card 
        className="bg-white/5 backdrop-blur-md border-white/10 cursor-pointer transition-all hover:bg-white/10 hover:scale-105"
        onClick={() => onNavigate('structure')}
      >
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Layout className="w-5 h-5 mr-2 text-blue-400" />
            Structure Builder
          </CardTitle>
          <CardDescription className="text-gray-300">
            Create and customize article structures
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white">
            <Layout className="w-4 h-4 mr-2" />
            Open Builder
          </Button>
        </CardContent>
      </Card>

      <Card 
        className="bg-white/5 backdrop-blur-md border-white/10 cursor-pointer transition-all hover:bg-white/10 hover:scale-105"
        onClick={() => onNavigate('shuffling')}
      >
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Shuffle className="w-5 h-5 mr-2 text-orange-400" />
            Smart Shuffling
          </CardTitle>
          <CardDescription className="text-gray-300">
            Automatically vary article structures
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button className="w-full bg-orange-600 hover:bg-orange-700 text-white">
            <Shuffle className="w-4 h-4 mr-2" />
            Configure Shuffling
          </Button>
        </CardContent>
      </Card>

      <Card 
        className="bg-white/5 backdrop-blur-md border-white/10 cursor-pointer transition-all hover:bg-white/10 hover:scale-105"
        onClick={() => onNavigate('generator')}
      >
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Wand2 className="w-5 h-5 mr-2 text-purple-400" />
            Content Generator
          </CardTitle>
          <CardDescription className="text-gray-300">
            Generate content using AI
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white">
            <Wand2 className="w-4 h-4 mr-2" />
            Start Generating
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default QuickToolsSection;
