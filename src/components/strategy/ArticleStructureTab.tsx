
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  FileText, 
  Plus, 
  Trash2, 
  ChevronUp, 
  ChevronDown, 
  Layout,
  List,
  BookOpen
} from 'lucide-react';
import { ArticleSection, ArticleStructureSettings } from '@/hooks/strategy/types';

interface ArticleStructureTabProps {
  articleStructure: ArticleStructureSettings;
  onArticleStructureChange: (structure: ArticleStructureSettings) => void;
}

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

const additionalSections = [
  { title: 'Customer Testimonials', description: 'Social proof and customer success stories' },
  { title: 'Key Statistics', description: 'Data and numbers to support your points' },
  { title: 'Case Study', description: 'Real-world example or success story' },
  { title: 'Practical Tips', description: 'Actionable advice and recommendations' },
  { title: 'FAQ Section', description: 'Common questions and answers' },
  { title: 'Additional Resources', description: 'Links and references for further reading' },
  { title: 'Comparison', description: 'Compare options or alternatives' },
  { title: 'Key Benefits', description: 'Highlight main advantages and benefits' },
  { title: 'Action Items', description: 'Specific steps readers should take' }
];

const ArticleStructureTab: React.FC<ArticleStructureTabProps> = ({
  articleStructure,
  onArticleStructureChange
}) => {
  const [animatingSection, setAnimatingSection] = useState<string | null>(null);
  const [removingSection, setRemovingSection] = useState<string | null>(null);
  const [returningSection, setReturningSection] = useState<string | null>(null);
  const moveSection = (id: string, direction: 'up' | 'down') => {
    const sections = [...articleStructure.sections];
    const index = sections.findIndex(s => s.id === id);
    
    if (direction === 'up' && index > 0) {
      [sections[index], sections[index - 1]] = [sections[index - 1], sections[index]];
    } else if (direction === 'down' && index < sections.length - 1) {
      [sections[index], sections[index + 1]] = [sections[index + 1], sections[index]];
    }
    
    const updatedSections = sections.map((section, idx) => ({
      ...section,
      order: idx + 1
    }));

    onArticleStructureChange({
      ...articleStructure,
      sections: updatedSections
    });
  };

  const toggleSection = (id: string, field: 'required' | 'enabled') => {
    const updatedSections = articleStructure.sections.map(section => 
      section.id === id 
        ? { ...section, [field]: !section[field] }
        : section
    );

    onArticleStructureChange({
      ...articleStructure,
      sections: updatedSections
    });
  };

  const addSection = (newSection: { title: string; description: string }) => {
    const id = newSection.title.toLowerCase().replace(/\s+/g, '-');
    
    // Check if section already exists
    const sectionExists = articleStructure.sections.some(section => section.id === id);
    if (sectionExists) {
      return;
    }
    
    // Set animation state
    setAnimatingSection(id);
    
    const newSectionData: ArticleSection = {
      ...newSection,
      id,
      enabled: true,
      required: false,
      order: articleStructure.sections.length + 1
    };

    // Add section immediately
    onArticleStructureChange({
      ...articleStructure,
      sections: [...articleStructure.sections, newSectionData]
    });

    // Clear animation after delay
    setTimeout(() => {
      setAnimatingSection(null);
    }, 300);
  };

  // Filter out sections that are already added
  const usedSectionIds = articleStructure.sections.map(s => s.id);
  const availableSections = additionalSections.filter(
    section => !usedSectionIds.includes(section.title.toLowerCase().replace(/\s+/g, '-'))
  );

  const removeSection = (id: string) => {
    // Set removing animation state
    setRemovingSection(id);
    
    // Remove after animation delay
    setTimeout(() => {
      const sectionToReturn = articleStructure.sections.find(section => section.id === id);
      const filteredSections = articleStructure.sections
        .filter(section => section.id !== id)
        .map((section, idx) => ({ ...section, order: idx + 1 }));

      onArticleStructureChange({
        ...articleStructure,
        sections: filteredSections
      });

      // Show returning animation if section found
      if (sectionToReturn) {
        setReturningSection(id);
        setTimeout(() => {
          setReturningSection(null);
        }, 300);
      }
      
      setRemovingSection(null);
    }, 200);
  };

  const applyTemplate = (template: typeof quickTemplates[0]) => {
    onArticleStructureChange({
      ...articleStructure,
      template: template.name,
      sections: articleStructure.sections.map(section => ({
        ...section,
        enabled: template.sections.includes(section.id)
      }))
    });
  };

  return (
    <div className="space-y-6">
      {/* Structure Toggle */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Layout className="w-5 h-5 mr-2" />
            Article Structure Control
          </CardTitle>
          <CardDescription className="text-gray-300">
            Enable structured article generation with custom sections
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-3">
            <Switch
              checked={articleStructure.structureEnabled}
              onCheckedChange={(enabled) => 
                onArticleStructureChange({
                  ...articleStructure,
                  structureEnabled: enabled
                })
              }
            />
            <Label className="text-white">
              Enable Article Structure Requirements
            </Label>
          </div>
          <p className="text-gray-400 text-sm mt-2">
            When enabled, all generated articles will follow your defined structure
          </p>
        </CardContent>
      </Card>

      {articleStructure.structureEnabled && (
        <>
          {/* Quick Templates */}
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Quick Templates</CardTitle>
              <CardDescription className="text-gray-300">
                Apply pre-built article structures
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {quickTemplates.map((template) => (
                  <Card 
                    key={template.name}
                    className={`bg-white/5 border-white/10 cursor-pointer transition-all hover:bg-white/10 ${
                      articleStructure.template === template.name ? 'ring-2 ring-blue-500' : ''
                    }`}
                    onClick={() => applyTemplate(template)}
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

          {/* Section Management */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">Article Sections</CardTitle>
                  <CardDescription className="text-gray-300">
                    Configure your article structure and section order
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {articleStructure.sections.map((section, index) => (
                    <div 
                      key={section.id}
                      className={`p-4 bg-white/5 rounded-lg border border-white/10 transition-all duration-300 ${
                        !section.enabled ? 'opacity-50' : ''
                      } ${
                        animatingSection === section.id ? 'animate-fade-in animate-scale-in' : ''
                      } ${
                        removingSection === section.id ? 'animate-fade-out animate-scale-out' : ''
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
                              disabled={index === articleStructure.sections.length - 1}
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
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            {/* Add Sections Sidebar */}
            <div>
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
                          className={`w-full justify-start text-left text-white border-white/20 hover:bg-white/10 transition-all duration-200 ${
                            returningSection === sectionId ? 'animate-fade-in animate-scale-in' : ''
                          }`}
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
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ArticleStructureTab;
