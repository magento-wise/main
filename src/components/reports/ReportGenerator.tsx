import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import {
  FileText,
  Download,
  Mail,
  Calendar as CalendarIcon,
  Users,
  BarChart3,
  TrendingUp,
  Clock,
  Target,
  Award,
  AlertCircle
} from 'lucide-react';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';

interface ReportConfig {
  name: string;
  type: 'summary' | 'detailed' | 'performance' | 'comparison';
  dateRange: {
    from?: Date;
    to?: Date;
  };
  salesPeople: string[];
  metrics: string[];
  format: 'pdf' | 'excel' | 'csv';
  includeCharts: boolean;
  includeTranscripts: boolean;
  includeRecommendations: boolean;
}

const reportTypes = [
  {
    value: 'summary',
    label: 'דוח סיכום',
    description: 'סקירה כללית של ביצועי המכירות',
    icon: BarChart3
  },
  {
    value: 'detailed',
    label: 'דוח מפורט',
    description: 'ניתוח מעמיק של כל שיחה',
    icon: FileText
  },
  {
    value: 'performance',
    label: 'דוח ביצועים',
    description: 'מטריקות ביצועים לפי איש מכירות',
    icon: TrendingUp
  },
  {
    value: 'comparison',
    label: 'דוח השוואתי',
    description: 'השוואה בין תקופות או אנשי מכירות',
    icon: Target
  }
];

const availableMetrics = [
  { id: 'total_calls', label: 'סה"כ שיחות', category: 'volume' },
  { id: 'avg_score', label: 'ציון ממוצע', category: 'performance' },
  { id: 'success_rate', label: 'שיעור הצלחה', category: 'performance' },
  { id: 'avg_duration', label: 'משך ממוצע', category: 'volume' },
  { id: 'conversion_rate', label: 'שיעור המרה', category: 'performance' },
  { id: 'top_techniques', label: 'טכניקות מובילות', category: 'analysis' },
  { id: 'common_objections', label: 'התנגדויות נפוצות', category: 'analysis' },
  { id: 'sentiment_analysis', label: 'ניתוח רגשות', category: 'analysis' },
  { id: 'call_outcomes', label: 'תוצאות שיחות', category: 'performance' },
  { id: 'improvement_areas', label: 'תחומי שיפור', category: 'analysis' }
];

const salesPeopleOptions = [
  'יוסי כהן',
  'שרה לוי',
  'דוד רוזן',
  'מיכל אברהם',
  'אלי שמואל'
];

export const ReportGenerator: React.FC = () => {
  const [config, setConfig] = useState<ReportConfig>({
    name: '',
    type: 'summary',
    dateRange: {
      from: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Last week
      to: new Date()
    },
    salesPeople: [],
    metrics: ['total_calls', 'avg_score', 'success_rate'],
    format: 'pdf',
    includeCharts: true,
    includeTranscripts: false,
    includeRecommendations: true
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [previewData, setPreviewData] = useState<any>(null);

  const updateConfig = (updates: Partial<ReportConfig>) => {
    setConfig(prev => ({ ...prev, ...updates }));
  };

  const toggleMetric = (metricId: string) => {
    const newMetrics = config.metrics.includes(metricId)
      ? config.metrics.filter(m => m !== metricId)
      : [...config.metrics, metricId];
    updateConfig({ metrics: newMetrics });
  };

  const toggleSalesPerson = (person: string) => {
    const newSalesPeople = config.salesPeople.includes(person)
      ? config.salesPeople.filter(p => p !== person)
      : [...config.salesPeople, person];
    updateConfig({ salesPeople: newSalesPeople });
  };

  const generatePreview = async () => {
    setIsGenerating(true);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Mock preview data
    setPreviewData({
      totalCalls: 156,
      avgScore: 7.2,
      successRate: 68,
      avgDuration: '12:34',
      topPerformer: 'יוסי כהן',
      improvementArea: 'טיפול בהתנגדויות'
    });
    
    setIsGenerating(false);
  };

  const generateReport = async () => {
    setIsGenerating(true);
    
    try {
      // Simulate report generation
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // In a real app, this would call the backend API
      console.log('Generating report with config:', config);
      
      // Simulate file download
      const blob = new Blob(['Mock report content'], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${config.name || 'report'}.${config.format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
    } catch (error) {
      console.error('Error generating report:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const sendReportByEmail = async () => {
    // TODO: Implement email sending
    console.log('Sending report by email');
  };

  const selectedReportType = reportTypes.find(type => type.value === config.type);
  const metricsByCategory = availableMetrics.reduce((acc, metric) => {
    if (!acc[metric.category]) acc[metric.category] = [];
    acc[metric.category].push(metric);
    return acc;
  }, {} as Record<string, typeof availableMetrics>);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Configuration */}
      <div className="lg:col-span-2 space-y-6">
        {/* Basic Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Basic Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium block mb-2">שם הדוח</label>
              <Input
                placeholder="דוח ביצועים שבועי..."
                value={config.name}
                onChange={(e) => updateConfig({ name: e.target.value })}
              />
            </div>

            <div>
              <label className="text-sm font-medium block mb-2">סוג דוח</label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {reportTypes.map(type => {
                  const Icon = type.icon;
                  return (
                    <Card
                      key={type.value}
                      className={`cursor-pointer transition-all ${
                        config.type === type.value
                          ? 'ring-2 ring-blue-500 bg-blue-50'
                          : 'hover:bg-gray-50'
                      }`}
                      onClick={() => updateConfig({ type: type.value as any })}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start space-x-3 rtl:space-x-reverse">
                          <Icon className="h-5 w-5 text-blue-600 mt-1" />
                          <div>
                            <h4 className="font-medium">{type.label}</h4>
                            <p className="text-sm text-gray-600 mt-1">
                              {type.description}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium block mb-2">טווח תאריכים</label>
              <div className="flex items-center space-x-2 rtl:space-x-reverse">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="justify-start">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {config.dateRange.from ? (
                        config.dateRange.to ? (
                          <>
                            {format(config.dateRange.from, 'dd/MM', { locale: he })} -{' '}
                            {format(config.dateRange.to, 'dd/MM', { locale: he })}
                          </>
                        ) : (
                          format(config.dateRange.from, 'dd/MM/yyyy', { locale: he })
                        )
                      ) : (
                        'בחר תאריך'
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="range"
                      selected={{
                        from: config.dateRange.from,
                        to: config.dateRange.to
                      }}
                      onSelect={(range) => updateConfig({ 
                        dateRange: { from: range?.from, to: range?.to } 
                      })}
                      numberOfMonths={2}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Sales People Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 rtl:space-x-reverse">
              <Users className="h-5 w-5" />
              <span>אנשי מכירות</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center space-x-2 rtl:space-x-reverse mb-3">
                <Checkbox
                  checked={config.salesPeople.length === salesPeopleOptions.length}
                  onCheckedChange={(checked) => {
                    updateConfig({ 
                      salesPeople: checked ? [...salesPeopleOptions] : [] 
                    });
                  }}
                />
                <label className="text-sm font-medium">בחר הכל</label>
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                {salesPeopleOptions.map(person => (
                  <div key={person} className="flex items-center space-x-2 rtl:space-x-reverse">
                    <Checkbox
                      checked={config.salesPeople.includes(person)}
                      onCheckedChange={() => toggleSalesPerson(person)}
                    />
                    <label className="text-sm">{person}</label>
                  </div>
                ))}
              </div>
              
              {config.salesPeople.length === 0 && (
                <p className="text-sm text-gray-500 mt-2">
                  לא נבחרו אנשי מכירות - הדוח יכלול את כולם
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Metrics Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 rtl:space-x-reverse">
              <BarChart3 className="h-5 w-5" />
              <span>מטריקות לכלול</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(metricsByCategory).map(([category, metrics]) => (
                <div key={category}>
                  <h4 className="font-medium text-sm mb-2 capitalize">
                    {category === 'volume' && 'נפח'}
                    {category === 'performance' && 'ביצועים'}
                    {category === 'analysis' && 'ניתוח'}
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {metrics.map(metric => (
                      <div key={metric.id} className="flex items-center space-x-2 rtl:space-x-reverse">
                        <Checkbox
                          checked={config.metrics.includes(metric.id)}
                          onCheckedChange={() => toggleMetric(metric.id)}
                        />
                        <label className="text-sm">{metric.label}</label>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Output Options */}
        <Card>
          <CardHeader>
            <CardTitle>אפשרויות יצוא</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium block mb-2">פורמט קובץ</label>
              <Select value={config.format} onValueChange={(value) => updateConfig({ format: value as any })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pdf">PDF</SelectItem>
                  <SelectItem value="excel">Excel</SelectItem>
                  <SelectItem value="csv">CSV</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <div className="flex items-center space-x-2 rtl:space-x-reverse">
                <Checkbox
                  checked={config.includeCharts}
                  onCheckedChange={(checked) => updateConfig({ includeCharts: !!checked })}
                />
                <label className="text-sm">כלול גרפים וויזואליזציות</label>
              </div>
              
              <div className="flex items-center space-x-2 rtl:space-x-reverse">
                <Checkbox
                  checked={config.includeTranscripts}
                  onCheckedChange={(checked) => updateConfig({ includeTranscripts: !!checked })}
                />
                <label className="text-sm">כלול תמלולי שיחות</label>
              </div>
              
              <div className="flex items-center space-x-2 rtl:space-x-reverse">
                <Checkbox
                  checked={config.includeRecommendations}
                  onCheckedChange={(checked) => updateConfig({ includeRecommendations: !!checked })}
                />
                <label className="text-sm">כלול המלצות לשיפור</label>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Preview & Actions */}
      <div className="space-y-6">
        {/* Preview */}
        <Card>
          <CardHeader>
            <CardTitle>תצוגה מקדימה</CardTitle>
          </CardHeader>
          <CardContent>
            {!previewData ? (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 mb-4">
                  לחץ על "צור תצוגה מקדימה" כדי לראות את הדוח
                </p>
                <Button 
                  variant="outline" 
                  onClick={generatePreview}
                  disabled={isGenerating}
                >
                  {isGenerating ? 'יוצר...' : 'צור תצוגה מקדימה'}
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-blue-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">
                      {previewData.totalCalls}
                    </div>
                    <div className="text-sm text-gray-600">סה"כ שיחות</div>
                  </div>
                  <div className="text-center p-3 bg-green-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">
                      {previewData.avgScore}
                    </div>
                    <div className="text-sm text-gray-600">ציון ממוצע</div>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>שיעור הצלחה:</span>
                    <span className="font-medium">{previewData.successRate}%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>משך ממוצע:</span>
                    <span className="font-medium">{previewData.avgDuration}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>מבצע מוביל:</span>
                    <span className="font-medium">{previewData.topPerformer}</span>
                  </div>
                </div>
                
                <div className="p-3 bg-yellow-50 rounded-lg">
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <AlertCircle className="h-4 w-4 text-yellow-600" />
                    <span className="text-sm font-medium">תחום לשיפור:</span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    {previewData.improvementArea}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Actions */}
        <Card>
          <CardHeader>
            <CardTitle>פעולות</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button 
              className="w-full" 
              onClick={generateReport}
              disabled={isGenerating || !config.name}
            >
              <Download className="h-4 w-4 mr-2" />
              {isGenerating ? 'Generating Report...' : 'Generate & Download Report'}
            </Button>
            
            <Button 
              variant="outline" 
              className="w-full"
              onClick={sendReportByEmail}
              disabled={isGenerating || !config.name}
            >
              <Mail className="h-4 w-4 mr-2" />
              Send by Email
            </Button>
            
            <Separator />
            
            <div className="text-xs text-gray-500 space-y-1">
              <p>• הדוח יכלול נתונים מ-{config.dateRange.from && format(config.dateRange.from, 'dd/MM')} עד {config.dateRange.to && format(config.dateRange.to, 'dd/MM')}</p>
              <p>• {config.metrics.length} מטריקות נבחרו</p>
              <p>• פורמט: {config.format.toUpperCase()}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};