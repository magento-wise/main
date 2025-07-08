
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { 
  FileText, 
  Plus, 
  Trash2, 
  ChevronUp, 
  ChevronDown, 
  Eye, 
  EyeOff,
  Play,
  Layout,
  List,
  BookOpen
} from 'lucide-react';

interface Section {
  id: string;
  title: string;
  description: string;
  required: boolean;
  enabled: boolean;
  order: number;
}

const defaultSections: Section[] = [
  {
    id: 'opening-hook',
    title: 'Opening Hook',
    description: 'Engaging introduction to capture reader attention',
    required: true,
    enabled: true,
    order: 1
  },
  {
    id: 'main-content',
    title: 'Main Content',
    description: 'Core content and value delivery',
    required: true,
    enabled: true,
    order: 2
  },
  {
    id: 'call-to-action',
    title: 'Call to Action',
    description: 'Clear next steps for the reader',
    required: true,
    enabled: true,
    order: 3
  },
  {
    id: 'summary',
    title: 'Summary',
    description: 'Key takeaways and conclusion',
    required: false,
    enabled: true,
    order: 4
  }
];

const additionalSections: Omit<Section, 'id' | 'order' | 'enabled'>[] = [
  {
    title: 'Customer Testimonials',
    description: 'Social proof and customer success stories',
    required: false
  },
  {
    title: 'Key Statistics',
    description: 'Data and numbers to support your points',
    required: false
  },
  {
    title: 'Case Study',
    description: 'Real-world example or success story',
    required: false
  },
  {
    title: 'Practical Tips',
    description: 'Actionable advice and recommendations',
    required: false
  },
  {
    title: 'FAQ Section',
    description: 'Common questions and answers',
    required: false
  },
  {
    title: 'Additional Resources',
    description: 'Links and references for further reading',
    required: false
  },
  {
    title: 'Comparison',
    description: 'Compare options or alternatives',
    required: false
  },
  {
    title: 'Key Benefits',
    description: 'Highlight main advantages and benefits',
    required: false
  },
  {
    title: 'Action Items',
    description: 'Specific steps readers should take',
    required: false
  }
];

const quickTemplates = [
  {
    name: 'Marketing Article',
    icon: FileText,
    description: 'Promotional content with benefits and CTA',
    sections: ['opening-hook', 'key-benefits', 'customer-testimonials', 'call-to-action']
  },
  {
    name: 'Tutorial Guide',
    icon: BookOpen,
    description: 'Step-by-step instructional content',
    sections: ['opening-hook', 'main-content', 'practical-tips', 'action-items', 'summary']
  },
  {
    name: 'Listicle',
    icon: List,
    description: 'List-based article format',
    sections: ['opening-hook', 'main-content', 'key-statistics', 'summary', 'call-to-action']
  }
];

const ArticleStructureBuilder: React.FC = () => {
  const [sections, setSections] = useState<Section[]>(defaultSections);
  const [previewMode, setPreviewMode] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [animatingSection, setAnimatingSection] = useState<string | null>(null);
  const [removingSection, setRemovingSection] = useState<string | null>(null);
  
  // Track which sections are currently in use
  const usedSectionIds = sections.map(s => s.id);
  const availableSections = additionalSections.filter(
    section => !usedSectionIds.includes(section.title.toLowerCase().replace(/\s+/g, '-'))
  );

  const handleTemplateSelect = (template: typeof quickTemplates[0]) => {
    setSelectedTemplate(template.name);
    // Reset sections and apply template
    const templateSections = defaultSections.map(section => ({
      ...section,
      enabled: template.sections.includes(section.id)
    }));
    setSections(templateSections);
  };

  const moveSection = (id: string, direction: 'up' | 'down') => {
    setSections(prev => {
      const newSections = [...prev];
      const index = newSections.findIndex(s => s.id === id);
      
      if (direction === 'up' && index > 0) {
        [newSections[index], newSections[index - 1]] = [newSections[index - 1], newSections[index]];
      } else if (direction === 'down' && index < newSections.length - 1) {
        [newSections[index], newSections[index + 1]] = [newSections[index + 1], newSections[index]];
      }
      
      return newSections.map((section, idx) => ({
        ...section,
        order: idx + 1
      }));
    });
  };

  const toggleSection = (id: string, field: 'required' | 'enabled') => {
    setSections(prev => 
      prev.map(section => 
        section.id === id 
          ? { ...section, [field]: !section[field] }
          : section
      )
    );
  };

  const addSection = (newSection: Omit<Section, 'id' | 'order' | 'enabled'>) => {
    const id = newSection.title.toLowerCase().replace(/\s+/g, '-');
    
    // Check if section already exists
    if (usedSectionIds.includes(id)) {
      return;
    }
    
    const newSectionData: Section = {
      ...newSection,
      id,
      enabled: true,
      order: sections.length + 1
    };
    
    // Set animation state
    setAnimatingSection(id);
    
    // Add section with animation
    setSections(prev => [...prev, newSectionData]);
    
    // Clear animation after delay
    setTimeout(() => {
      setAnimatingSection(null);
    }, 300);
  };

  const removeSection = (id: string) => {
    // Set removing animation state
    setRemovingSection(id);
    
    // Remove after animation delay
    setTimeout(() => {
      setSections(prev => 
        prev.filter(section => section.id !== id)
          .map((section, idx) => ({ ...section, order: idx + 1 }))
      );
      setRemovingSection(null);
    }, 200);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white mb-2">Article Structure Builder</h2>
        <p className="text-gray-300 mb-6">Create and customize your article structure templates</p>
      </div>

      {/* Quick Start Templates */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Layout className="w-5 h-5 mr-2" />
            Quick Start Templates
          </CardTitle>
          <CardDescription className="text-gray-300">
            Choose a pre-built template to get started quickly
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {quickTemplates.map((template) => (
              <Card 
                key={template.name}
                className={`bg-white/5 border-white/10 cursor-pointer transition-all hover:bg-white/10 ${
                  selectedTemplate === template.name ? 'ring-2 ring-blue-500' : ''
                }`}
                onClick={() => handleTemplateSelect(template)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start space-x-3">
                    <div className="p-2 bg-blue-600/20 rounded-lg">
                      <template.icon className="w-5 h-5 text-blue-400" />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-white font-medium mb-1">{template.name}</h4>
                      <p className="text-gray-300 text-sm">{template.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Main Structure Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Section List */}
        <div className="lg:col-span-2">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="text-white">Article Sections</CardTitle>
                  <CardDescription className="text-gray-300">
                    Drag to reorder, toggle required/optional and enabled/disabled
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPreviewMode(!previewMode)}
                  className="text-white border-white/20"
                >
                  {previewMode ? <EyeOff className="w-4 h-4 mr-2" /> : <Eye className="w-4 h-4 mr-2" />}
                  {previewMode ? 'Edit Mode' : 'Preview Mode'}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {sections.map((section, index) => (
                <div 
                  key={section.id}
                  className={`p-4 bg-white/5 rounded-lg border border-white/10 transition-all duration-300 ${
                    !section.enabled ? 'opacity-50' : ''
                  } ${
                    animatingSection === section.id ? 'animate-fade-in scale-in' : ''
                  } ${
                    removingSection === section.id ? 'animate-fade-out scale-out opacity-0 transform scale-95' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h4 className="text-white font-medium">{section.title}</h4>
                        <Badge variant={section.required ? "default" : "secondary"}>
                          {section.required ? 'Required' : 'Optional'}
                        </Badge>
                        <Badge variant={section.enabled ? "default" : "outline"}>
                          {section.enabled ? 'Enabled' : 'Disabled'}
                        </Badge>
                      </div>
                      <p className="text-gray-300 text-sm">{section.description}</p>
                    </div>
                    
                    {!previewMode && (
                      <div className="flex items-center space-x-2">
                        {/* Toggle Controls */}
                        <div className="flex flex-col space-y-2">
                          <div className="flex items-center space-x-2">
                            <span className="text-xs text-gray-400">Required</span>
                            <Switch
                              checked={section.required}
                              onCheckedChange={() => toggleSection(section.id, 'required')}
                            />
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className="text-xs text-gray-400">Enabled</span>
                            <Switch
                              checked={section.enabled}
                              onCheckedChange={() => toggleSection(section.id, 'enabled')}
                            />
                          </div>
                        </div>

                        {/* Reorder Controls */}
                        <div className="flex flex-col space-y-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => moveSection(section.id, 'up')}
                            disabled={index === 0}
                            className="h-8 w-8 p-0 text-white"
                          >
                            <ChevronUp className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => moveSection(section.id, 'down')}
                            disabled={index === sections.length - 1}
                            className="h-8 w-8 p-0 text-white"
                          >
                            <ChevronDown className="w-4 h-4" />
                          </Button>
                        </div>

                        {/* Remove Button */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeSection(section.id)}
                          className="h-8 w-8 p-0 text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Add Sections Sidebar */}
        <div className="space-y-6">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Plus className="w-5 h-5 mr-2" />
                Add Sections
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {availableSections.length > 0 ? (
                availableSections.map((section) => {
                  const sectionId = section.title.toLowerCase().replace(/\s+/g, '-');
                  return (
                    <Button
                      key={section.title}
                      variant="outline"
                      className="w-full justify-start text-left text-white border-white/20 hover:bg-white/10 transition-all duration-200 hover:scale-[1.02] hover:shadow-lg"
                      onClick={() => addSection(section)}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      <div>
                        <div className="font-medium">{section.title}</div>
                        <div className="text-xs text-gray-400">{section.description}</div>
                      </div>
                    </Button>
                  );
                })
              ) : (
                <div className="text-center py-6">
                  <div className="text-gray-400 text-sm mb-2">All sections have been added</div>
                  <Badge variant="secondary" className="bg-green-600/20 text-green-400">
                    Complete
                  </Badge>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button className="w-full bg-green-600 hover:bg-green-700 text-white">
                <Play className="w-4 h-4 mr-2" />
                Generate Content
              </Button>
              <Button variant="outline" className="w-full text-white border-white/20">
                Save Template
              </Button>
              <Button variant="outline" className="w-full text-white border-white/20">
                Reset to Default
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ArticleStructureBuilder;
