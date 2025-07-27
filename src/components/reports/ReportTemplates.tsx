import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  FileText, 
  Plus, 
  Edit, 
  Copy, 
  Trash2, 
  Star,
  BarChart3,
  TrendingUp,
  Users,
  Target
} from 'lucide-react';

interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  type: 'summary' | 'detailed' | 'performance' | 'comparison';
  metrics: string[];
  isDefault: boolean;
  isFavorite: boolean;
  createdAt: Date;
  lastUsed?: Date;
  usageCount: number;
}

const mockTemplates: ReportTemplate[] = [
  {
    id: '1',
    name: 'דוח ביצועים שבועי',
    description: 'דוח סיכום שבועי עם מטריקות ביצועים עיקריות',
    type: 'summary',
    metrics: ['total_calls', 'avg_score', 'success_rate', 'conversion_rate'],
    isDefault: true,
    isFavorite: true,
    createdAt: new Date('2024-01-15'),
    lastUsed: new Date('2024-01-20'),
    usageCount: 45
  },
  {
    id: '2',
    name: 'ניתוח מפורט לקוחות',
    description: 'דוח מפורט עם תמלולים והמלצות לשיפור',
    type: 'detailed',
    metrics: ['total_calls', 'avg_duration', 'sentiment_analysis', 'improvement_areas'],
    isDefault: false,
    isFavorite: false,
    createdAt: new Date('2024-01-10'),
    lastUsed: new Date('2024-01-18'),
    usageCount: 12
  },
  {
    id: '3',
    name: 'השוואת אנשי מכירות',
    description: 'דוח השוואתי בין אנשי מכירות שונים',
    type: 'comparison',
    metrics: ['avg_score', 'success_rate', 'top_techniques', 'call_outcomes'],
    isDefault: false,
    isFavorite: true,
    createdAt: new Date('2024-01-05'),
    usageCount: 28
  }
];

const typeIcons = {
  summary: BarChart3,
  detailed: FileText,
  performance: TrendingUp,
  comparison: Target
};

const typeLabels = {
  summary: 'סיכום',
  detailed: 'מפורט',
  performance: 'ביצועים',
  comparison: 'השוואתי'
};

export const ReportTemplates: React.FC = () => {
  const [templates, setTemplates] = useState<ReportTemplate[]>(mockTemplates);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');

  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = selectedType === 'all' || template.type === selectedType;
    return matchesSearch && matchesType;
  });

  const toggleFavorite = (templateId: string) => {
    setTemplates(prev => prev.map(template => 
      template.id === templateId 
        ? { ...template, isFavorite: !template.isFavorite }
        : template
    ));
  };

  const duplicateTemplate = (template: ReportTemplate) => {
    const newTemplate: ReportTemplate = {
      ...template,
      id: Date.now().toString(),
      name: `${template.name} (עותק)`,
      isDefault: false,
      isFavorite: false,
      createdAt: new Date(),
      lastUsed: undefined,
      usageCount: 0
    };
    setTemplates(prev => [...prev, newTemplate]);
  };

  const deleteTemplate = (templateId: string) => {
    setTemplates(prev => prev.filter(template => template.id !== templateId));
  };

  const useTemplate = (template: ReportTemplate) => {
    // Update usage statistics
    setTemplates(prev => prev.map(t => 
      t.id === template.id 
        ? { ...t, lastUsed: new Date(), usageCount: t.usageCount + 1 }
        : t
    ));
    
    // TODO: Navigate to report generator with template config
    console.log('Using template:', template);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">תבניות דוחות</h2>
          <p className="text-gray-600 text-sm mt-1">
            נהל תבניות דוחות מותאמות אישית לשימוש חוזר
          </p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-1" />
          תבנית חדשה
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center space-x-4 rtl:space-x-reverse">
            <div className="flex-1">
              <Input
                placeholder="חיפוש תבניות..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <Button
                variant={selectedType === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedType('all')}
              >
                הכל
              </Button>
              {Object.entries(typeLabels).map(([type, label]) => (
                <Button
                  key={type}
                  variant={selectedType === type ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedType(type)}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTemplates.map(template => {
          const TypeIcon = typeIcons[template.type];
          
          return (
            <Card key={template.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <TypeIcon className="h-5 w-5 text-blue-600" />
                    <div>
                      <CardTitle className="text-base">{template.name}</CardTitle>
                      <div className="flex items-center space-x-2 rtl:space-x-reverse mt-1">
                        <Badge variant="outline" className="text-xs">
                          {typeLabels[template.type]}
                        </Badge>
                        {template.isDefault && (
                          <Badge variant="secondary" className="text-xs">
                            ברירת מחדל
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleFavorite(template.id)}
                    className="p-1"
                  >
                    <Star 
                      className={`h-4 w-4 ${
                        template.isFavorite 
                          ? 'fill-yellow-400 text-yellow-400' 
                          : 'text-gray-400'
                      }`} 
                    />
                  </Button>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                <p className="text-sm text-gray-600">
                  {template.description}
                </p>
                
                <div className="space-y-2">
                  <div className="text-xs text-gray-500">
                    מטריקות: {template.metrics.length}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {template.metrics.slice(0, 3).map(metric => (
                      <Badge key={metric} variant="outline" className="text-xs">
                        {metric}
                      </Badge>
                    ))}
                    {template.metrics.length > 3 && (
                      <Badge variant="outline" className="text-xs">
                        +{template.metrics.length - 3}
                      </Badge>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>שימושים: {template.usageCount}</span>
                  {template.lastUsed && (
                    <span>
                      שימוש אחרון: {template.lastUsed.toLocaleDateString('he-IL')}
                    </span>
                  )}
                </div>
                
                <div className="flex items-center space-x-2 rtl:space-x-reverse pt-2 border-t">
                  <Button 
                    size="sm" 
                    className="flex-1"
                    onClick={() => useTemplate(template)}
                  >
                    השתמש
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => duplicateTemplate(template)}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  {!template.isDefault && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteTemplate(template.id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredTemplates.length === 0 && (
        <Card>
          <CardContent className="p-8 text-center">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              לא נמצאו תבניות
            </h3>
            <p className="text-gray-600 mb-4">
              {searchTerm ? 'נסה לשנות את מונח החיפוש' : 'צור תבנית חדשה כדי להתחיל'}
            </p>
            <Button>
              <Plus className="h-4 w-4 mr-1" />
              צור תבנית חדשה
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};