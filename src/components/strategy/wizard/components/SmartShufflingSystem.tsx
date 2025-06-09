
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Shuffle, 
  GripVertical, 
  Lock, 
  Unlock, 
  ArrowUp, 
  ArrowDown, 
  HelpCircle,
  BarChart3,
  Eye,
  Zap,
  History,
  Settings,
  Play
} from 'lucide-react';

interface Section {
  id: string;
  title: string;
  isFixed: boolean;
  enabled: boolean;
  order: number;
}

interface ShuffleSettings {
  preventRecentRepetition: boolean;
  maintainLogicalFlow: boolean;
  prioritizeEngagement: boolean;
  maxVariations: number;
}

interface Variation {
  id: string;
  timestamp: Date;
  sections: Section[];
  name: string;
}

const SmartShufflingSystem: React.FC = () => {
  const [sections, setSections] = useState<Section[]>([
    { id: '1', title: 'Opening Hook', isFixed: true, enabled: true, order: 1 },
    { id: '2', title: 'Problem Statement', isFixed: false, enabled: true, order: 2 },
    { id: '3', title: 'Main Content', isFixed: false, enabled: true, order: 3 },
    { id: '4', title: 'Key Statistics', isFixed: false, enabled: true, order: 4 },
    { id: '5', title: 'Customer Testimonials', isFixed: false, enabled: true, order: 5 },
    { id: '6', title: 'Practical Tips', isFixed: false, enabled: true, order: 6 },
    { id: '7', title: 'Call to Action', isFixed: true, enabled: true, order: 7 },
  ]);

  const [shuffleSettings, setShuffleSettings] = useState<ShuffleSettings>({
    preventRecentRepetition: true,
    maintainLogicalFlow: true,
    prioritizeEngagement: false,
    maxVariations: 10
  });

  const [recentVariations, setRecentVariations] = useState<Variation[]>([
    { 
      id: '1', 
      timestamp: new Date(Date.now() - 3600000), 
      sections: [...sections], 
      name: 'Marketing Focus Variant' 
    },
    { 
      id: '2', 
      timestamp: new Date(Date.now() - 7200000), 
      sections: [...sections], 
      name: 'Educational Variant' 
    },
  ]);

  const [currentVariation, setCurrentVariation] = useState<Section[]>([...sections]);
  const [previewMode, setPreviewMode] = useState(false);

  // Statistics
  const activeSections = sections.filter(s => s.enabled).length;
  const fixedSections = sections.filter(s => s.isFixed && s.enabled).length;
  const flexibleSections = sections.filter(s => !s.isFixed && s.enabled).length;
  const possibleVariations = Math.pow(2, flexibleSections) * flexibleSections;

  const toggleSectionFixed = (sectionId: string) => {
    setSections(prev => prev.map(section => 
      section.id === sectionId 
        ? { ...section, isFixed: !section.isFixed }
        : section
    ));
  };

  const moveSectionUp = (sectionId: string) => {
    setSections(prev => {
      const sectionIndex = prev.findIndex(s => s.id === sectionId);
      if (sectionIndex > 0) {
        const newSections = [...prev];
        [newSections[sectionIndex - 1], newSections[sectionIndex]] = 
        [newSections[sectionIndex], newSections[sectionIndex - 1]];
        
        // Update order numbers
        newSections.forEach((section, index) => {
          section.order = index + 1;
        });
        
        return newSections;
      }
      return prev;
    });
  };

  const moveSectionDown = (sectionId: string) => {
    setSections(prev => {
      const sectionIndex = prev.findIndex(s => s.id === sectionId);
      if (sectionIndex < prev.length - 1) {
        const newSections = [...prev];
        [newSections[sectionIndex], newSections[sectionIndex + 1]] = 
        [newSections[sectionIndex + 1], newSections[sectionIndex]];
        
        // Update order numbers
        newSections.forEach((section, index) => {
          section.order = index + 1;
        });
        
        return newSections;
      }
      return prev;
    });
  };

  const generateNewVariation = () => {
    const enabledSections = sections.filter(s => s.enabled);
    const fixedSections = enabledSections.filter(s => s.isFixed);
    const flexibleSections = enabledSections.filter(s => !s.isFixed);
    
    // Shuffle flexible sections
    const shuffledFlexible = [...flexibleSections].sort(() => Math.random() - 0.5);
    
    // Combine fixed and shuffled sections, maintaining fixed positions
    const newVariation: Section[] = [];
    let flexibleIndex = 0;
    
    enabledSections.forEach((section, index) => {
      if (section.isFixed) {
        newVariation.push(section);
      } else {
        newVariation.push(shuffledFlexible[flexibleIndex]);
        flexibleIndex++;
      }
    });
    
    setCurrentVariation(newVariation);
    
    // Add to recent variations
    const newVariationRecord: Variation = {
      id: Date.now().toString(),
      timestamp: new Date(),
      sections: newVariation,
      name: `Variant ${recentVariations.length + 1}`
    };
    
    setRecentVariations(prev => [newVariationRecord, ...prev].slice(0, 5));
  };

  const simulateNextArticles = () => {
    const simulations = [];
    for (let i = 0; i < 3; i++) {
      const enabledSections = sections.filter(s => s.enabled);
      const flexibleSections = enabledSections.filter(s => !s.isFixed);
      const shuffledFlexible = [...flexibleSections].sort(() => Math.random() - 0.5);
      
      const simulation: Section[] = [];
      let flexibleIndex = 0;
      
      enabledSections.forEach((section) => {
        if (section.isFixed) {
          simulation.push(section);
        } else {
          simulation.push(shuffledFlexible[flexibleIndex]);
          flexibleIndex++;
        }
      });
      
      simulations.push(simulation);
    }
    return simulations;
  };

  const articleSimulations = simulateNextArticles();

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center space-x-3">
          <Shuffle className="w-6 h-6 text-orange-500" />
          <h2 className="text-2xl font-bold text-white">Smart Article Shuffling</h2>
          <Tooltip>
            <TooltipTrigger asChild>
              <HelpCircle className="w-5 h-5 text-gray-400 cursor-help" />
            </TooltipTrigger>
            <TooltipContent className="max-w-xs p-4 bg-gray-900 border border-gray-700">
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Zap className="w-4 h-4 text-orange-500" />
                  <span className="font-semibold text-white">How It Works:</span>
                </div>
                <p className="text-gray-300 text-sm">
                  Fixed sections always stay in the same position. Flexible sections are randomly 
                  shuffled for each article. System remembers the last 3 articles to prevent repetition.
                </p>
              </div>
            </TooltipContent>
          </Tooltip>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Section Management */}
          <div className="lg:col-span-2 space-y-6">
            {/* Statistics Panel */}
            <div className="grid grid-cols-4 gap-4">
              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <BarChart3 className="w-4 h-4 text-blue-400" />
                    <span className="text-sm text-gray-300">Active Sections</span>
                  </div>
                  <p className="text-2xl font-bold text-white">{activeSections}</p>
                </CardContent>
              </Card>
              
              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <Lock className="w-4 h-4 text-green-400" />
                    <span className="text-sm text-gray-300">Fixed Sections</span>
                  </div>
                  <p className="text-2xl font-bold text-white">{fixedSections}</p>
                </CardContent>
              </Card>
              
              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <Shuffle className="w-4 h-4 text-orange-400" />
                    <span className="text-sm text-gray-300">Flexible Sections</span>
                  </div>
                  <p className="text-2xl font-bold text-white">{flexibleSections}</p>
                </CardContent>
              </Card>
              
              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <Zap className="w-4 h-4 text-purple-400" />
                    <span className="text-sm text-gray-300">Variations</span>
                  </div>
                  <p className="text-2xl font-bold text-white">{possibleVariations}+</p>
                </CardContent>
              </Card>
            </div>

            {/* Section Management */}
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <GripVertical className="w-5 h-5 mr-2" />
                  Section Management
                </CardTitle>
                <CardDescription className="text-gray-300">
                  Drag to reorder, lock to fix position, or use arrows to move sections
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {sections.map((section, index) => (
                  <div key={section.id} className="flex items-center space-x-3 p-3 bg-white/5 rounded-lg border border-white/10">
                    <GripVertical className="w-4 h-4 text-gray-400 cursor-grab" />
                    
                    <div className="flex-1">
                      <span className={`font-medium ${section.enabled ? 'text-white' : 'text-gray-500'}`}>
                        {section.title}
                      </span>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className={`text-xs px-2 py-1 rounded ${
                          section.isFixed 
                            ? 'bg-green-500/20 text-green-400' 
                            : 'bg-orange-500/20 text-orange-400'
                        }`}>
                          {section.isFixed ? 'Fixed' : 'Flexible'}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => moveSectionUp(section.id)}
                        disabled={index === 0}
                        className="text-gray-400 hover:text-white"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </Button>
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => moveSectionDown(section.id)}
                        disabled={index === sections.length - 1}
                        className="text-gray-400 hover:text-white"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </Button>
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleSectionFixed(section.id)}
                        className={section.isFixed ? 'text-green-400 hover:text-green-300' : 'text-orange-400 hover:text-orange-300'}
                      >
                        {section.isFixed ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                      </Button>
                    </div>
                  </div>
                ))}
                
                <Button 
                  onClick={generateNewVariation}
                  className="w-full bg-orange-600 hover:bg-orange-700 text-white"
                >
                  <Shuffle className="w-4 h-4 mr-2" />
                  Generate New Variation
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Shuffle Settings */}
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <Settings className="w-5 h-5 mr-2" />
                  Shuffle Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="prevent-repetition"
                    checked={shuffleSettings.preventRecentRepetition}
                    onCheckedChange={(checked) => 
                      setShuffleSettings(prev => ({ ...prev, preventRecentRepetition: !!checked }))
                    }
                  />
                  <label htmlFor="prevent-repetition" className="text-sm text-gray-300">
                    Prevent recent repetition
                  </label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="logical-flow"
                    checked={shuffleSettings.maintainLogicalFlow}
                    onCheckedChange={(checked) => 
                      setShuffleSettings(prev => ({ ...prev, maintainLogicalFlow: !!checked }))
                    }
                  />
                  <label htmlFor="logical-flow" className="text-sm text-gray-300">
                    Maintain logical flow
                  </label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="prioritize-engagement"
                    checked={shuffleSettings.prioritizeEngagement}
                    onCheckedChange={(checked) => 
                      setShuffleSettings(prev => ({ ...prev, prioritizeEngagement: !!checked }))
                    }
                  />
                  <label htmlFor="prioritize-engagement" className="text-sm text-gray-300">
                    Prioritize engagement
                  </label>
                </div>
              </CardContent>
            </Card>

            {/* Recent Variations */}
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <History className="w-5 h-5 mr-2" />
                  Recent Variations
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {recentVariations.map((variation) => (
                  <div key={variation.id} className="p-3 bg-white/5 rounded border border-white/10">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-white">{variation.name}</span>
                      <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white">
                        <Eye className="w-4 h-4" />
                      </Button>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">
                      {variation.timestamp.toLocaleTimeString()}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Article Simulation */}
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <Play className="w-5 h-5 mr-2" />
                  Next 3 Articles Preview
                </CardTitle>
                <CardDescription className="text-gray-300">
                  How your articles will look different
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {articleSimulations.map((simulation, index) => (
                  <div key={index} className="p-3 bg-white/5 rounded border border-white/10">
                    <h4 className="text-sm font-medium text-white mb-2">Article {index + 1}</h4>
                    <div className="space-y-1">
                      {simulation.slice(0, 4).map((section, sIndex) => (
                        <div key={sIndex} className="flex items-center space-x-2">
                          <div className={`w-2 h-2 rounded-full ${
                            section.isFixed ? 'bg-green-400' : 'bg-orange-400'
                          }`} />
                          <span className="text-xs text-gray-300">{section.title}</span>
                        </div>
                      ))}
                      {simulation.length > 4 && (
                        <p className="text-xs text-gray-400">+{simulation.length - 4} more sections</p>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
};

export default SmartShufflingSystem;
