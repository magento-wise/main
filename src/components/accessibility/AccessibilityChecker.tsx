import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  CheckCircle, 
  AlertTriangle, 
  XCircle,
  Eye,
  Keyboard,
  MousePointer,
  Type,
  Palette,
  Volume2,
  RefreshCw,
  FileText,
  Download
} from 'lucide-react';

interface AccessibilityIssue {
  id: string;
  type: 'error' | 'warning' | 'info';
  category: 'visual' | 'keyboard' | 'screen-reader' | 'structure' | 'color';
  title: string;
  description: string;
  element?: string;
  suggestion: string;
  wcagLevel: 'A' | 'AA' | 'AAA';
  wcagCriterion: string;
}

interface AccessibilityReport {
  score: number;
  totalChecks: number;
  passed: number;
  warnings: number;
  errors: number;
  issues: AccessibilityIssue[];
  timestamp: Date;
}

const categoryIcons = {
  visual: Eye,
  keyboard: Keyboard,
  'screen-reader': Volume2,
  structure: FileText,
  color: Palette,
};

const categoryLabels = {
  visual: 'חזותי',
  keyboard: 'מקלדת',
  'screen-reader': 'קורא מסך',
  structure: 'מבנה',
  color: 'צבע',
};

export const AccessibilityChecker: React.FC = () => {
  const [report, setReport] = useState<AccessibilityReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const runAccessibilityCheck = async () => {
    setLoading(true);
    
    try {
      // Simulate accessibility checking
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const mockIssues: AccessibilityIssue[] = [
        {
          id: '1',
          type: 'error',
          category: 'visual',
          title: 'ניגודיות צבעים נמוכה',
          description: 'הניגודיות בין הטקסט לרקע נמוכה מהנדרש',
          element: 'button.secondary',
          suggestion: 'השתמש בצבעים עם ניגודיות של לפחות 4.5:1',
          wcagLevel: 'AA',
          wcagCriterion: '1.4.3'
        },
        {
          id: '2',
          type: 'warning',
          category: 'keyboard',
          title: 'אלמנט לא נגיש במקלדת',
          description: 'אלמנט אינטראקטיבי שאינו נגיש באמצעות מקלדת',
          element: 'div.clickable',
          suggestion: 'הוסף tabindex="0" ו-onKeyDown handler',
          wcagLevel: 'A',
          wcagCriterion: '2.1.1'
        },
        {
          id: '3',
          type: 'error',
          category: 'screen-reader',
          title: 'חסר alt text לתמונה',
          description: 'תמונה ללא טקסט אלטרנטיבי',
          element: 'img.chart',
          suggestion: 'הוסף alt attribute עם תיאור משמעותי',
          wcagLevel: 'A',
          wcagCriterion: '1.1.1'
        },
        {
          id: '4',
          type: 'warning',
          category: 'structure',
          title: 'מבנה כותרות לא תקין',
          description: 'דילוג ברמת כותרות (h1 ישירות ל-h3)',
          element: 'h3.section-title',
          suggestion: 'השתמש בכותרות בסדר היררכי',
          wcagLevel: 'AA',
          wcagCriterion: '1.3.1'
        },
        {
          id: '5',
          type: 'info',
          category: 'visual',
          title: 'גודל יעד מגע קטן',
          description: 'כפתור קטן מדי למכשירי מגע',
          element: 'button.icon-only',
          suggestion: 'הגדל את גודל הכפתור לפחות 44x44 פיקסלים',
          wcagLevel: 'AAA',
          wcagCriterion: '2.5.5'
        }
      ];

      const errors = mockIssues.filter(issue => issue.type === 'error').length;
      const warnings = mockIssues.filter(issue => issue.type === 'warning').length;
      const totalChecks = 25;
      const passed = totalChecks - errors - warnings;
      const score = Math.round((passed / totalChecks) * 100);

      setReport({
        score,
        totalChecks,
        passed,
        warnings,
        errors,
        issues: mockIssues,
        timestamp: new Date()
      });
    } catch (error) {
      console.error('Error running accessibility check:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredIssues = report?.issues.filter(issue => 
    selectedCategory === 'all' || issue.category === selectedCategory
  ) || [];

  const getIssueIcon = (type: string) => {
    switch (type) {
      case 'error':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      default:
        return <CheckCircle className="h-4 w-4 text-blue-500" />;
    }
  };

  const getIssueColor = (type: string) => {
    switch (type) {
      case 'error':
        return 'bg-red-50 border-red-200';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200';
      default:
        return 'bg-blue-50 border-blue-200';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  const exportReport = () => {
    if (!report) return;

    const reportData = {
      ...report,
      generatedBy: 'מערכת ניתוח שיחות מכירה',
      url: window.location.href,
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], {
      type: 'application/json'
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `accessibility-report-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getCategoryCount = (category: string) => {
    return report?.issues.filter(issue => issue.category === category).length || 0;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">בדיקת נגישות</h2>
          <p className="text-gray-600 text-sm mt-1">
            בדיקה אוטומטית של תקני נגישות WCAG 2.1
          </p>
        </div>
        
        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <Button
            onClick={runAccessibilityCheck}
            disabled={loading}
            className="flex items-center space-x-2 rtl:space-x-reverse"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'בודק...' : 'הרץ בדיקה'}</span>
          </Button>
          
          {report && (
            <Button
              variant="outline"
              onClick={exportReport}
              className="flex items-center space-x-2 rtl:space-x-reverse"
            >
              <Download className="h-4 w-4" />
              <span>ייצא דוח</span>
            </Button>
          )}
        </div>
      </div>

      {/* Results Summary */}
      {report && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <div className={`text-3xl font-bold ${getScoreColor(report.score)}`}>
                {report.score}%
              </div>
              <div className="text-sm text-gray-600">ציון נגישות</div>
              <Progress value={report.score} className="mt-2" />
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-green-600">
                {report.passed}
              </div>
              <div className="text-sm text-gray-600">בדיקות עברו</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-yellow-600">
                {report.warnings}
              </div>
              <div className="text-sm text-gray-600">אזהרות</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-red-600">
                {report.errors}
              </div>
              <div className="text-sm text-gray-600">שגיאות</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Category Filters */}
      {report && (
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-2">
              <Button
                variant={selectedCategory === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedCategory('all')}
              >
                הכל ({report.issues.length})
              </Button>
              
              {Object.entries(categoryLabels).map(([key, label]) => {
                const Icon = categoryIcons[key as keyof typeof categoryIcons];
                const count = getCategoryCount(key);
                
                return (
                  <Button
                    key={key}
                    variant={selectedCategory === key ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedCategory(key)}
                    className="flex items-center space-x-1 rtl:space-x-reverse"
                  >
                    <Icon className="h-3 w-3" />
                    <span>{label} ({count})</span>
                  </Button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Issues List */}
      {report && (
        <div className="space-y-3">
          {filteredIssues.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  אין בעיות בקטגוריה זו
                </h3>
                <p className="text-gray-600">
                  כל הבדיקות בקטגוריה זו עברו בהצלחה
                </p>
              </CardContent>
            </Card>
          ) : (
            filteredIssues.map(issue => (
              <Card key={issue.id} className={`border-l-4 ${getIssueColor(issue.type)}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 rtl:space-x-reverse mb-2">
                        {getIssueIcon(issue.type)}
                        <h4 className="font-medium">{issue.title}</h4>
                        <Badge variant="outline" className="text-xs">
                          WCAG {issue.wcagLevel} - {issue.wcagCriterion}
                        </Badge>
                      </div>
                      
                      <p className="text-gray-700 mb-2">{issue.description}</p>
                      
                      {issue.element && (
                        <div className="mb-2">
                          <span className="text-sm font-medium text-gray-600">אלמנט: </span>
                          <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                            {issue.element}
                          </code>
                        </div>
                      )}
                      
                      <div className="bg-blue-50 p-3 rounded-lg">
                        <div className="flex items-start space-x-2 rtl:space-x-reverse">
                          <CheckCircle className="h-4 w-4 text-blue-600 mt-0.5" />
                          <div>
                            <div className="text-sm font-medium text-blue-800 mb-1">
                              הצעה לתיקון:
                            </div>
                            <div className="text-sm text-blue-700">
                              {issue.suggestion}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2 rtl:space-x-reverse ml-4">
                      {React.createElement(categoryIcons[issue.category], {
                        className: "h-5 w-5 text-gray-400"
                      })}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {/* No Report State */}
      {!report && !loading && (
        <Card>
          <CardContent className="p-8 text-center">
            <CheckCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              בדיקת נגישות
            </h3>
            <p className="text-gray-600 mb-4">
              הרץ בדיקת נגישות כדי לזהות בעיות ולקבל הצעות לשיפור
            </p>
            <Button onClick={runAccessibilityCheck}>
              התחל בדיקה
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Loading State */}
      {loading && (
        <Card>
          <CardContent className="p-8 text-center">
            <RefreshCw className="h-12 w-12 text-blue-600 mx-auto mb-4 animate-spin" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              בודק נגישות...
            </h3>
            <p className="text-gray-600">
              מריץ בדיקות נגישות על הדף הנוכחי
            </p>
          </CardContent>
        </Card>
      )}

      {/* Report Timestamp */}
      {report && (
        <div className="text-center text-sm text-gray-500">
          דוח נוצר ב-{report.timestamp.toLocaleString('he-IL')}
        </div>
      )}
    </div>
  );
};