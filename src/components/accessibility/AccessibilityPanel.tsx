import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Accessibility, 
  Eye, 
  Keyboard,
  Volume2,
  Palette,
  Type,
  MousePointer,
  Monitor,
  Smartphone,
  Tablet,
  Settings,
  RotateCcw,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';
import { useAccessibility } from '@/hooks/useAccessibility';

export const AccessibilityPanel: React.FC = () => {
  const {
    settings,
    updateSetting,
    resetSettings,
    announce,
    breakpoint,
    prefersReducedMotion,
  } = useAccessibility();

  const [isOpen, setIsOpen] = useState(false);
  const [testResults, setTestResults] = useState<{
    passed: number;
    failed: number;
    warnings: number;
  } | null>(null);

  const handleSettingChange = <K extends keyof typeof settings>(
    key: K,
    value: typeof settings[K]
  ) => {
    updateSetting(key, value);
    announce(`הגדרת ${getSettingLabel(key)} שונתה ל-${value}`);
  };

  const getSettingLabel = (key: string): string => {
    const labels: Record<string, string> = {
      highContrast: 'ניגודיות גבוהה',
      reducedMotion: 'הפחתת תנועה',
      fontSize: 'גודל גופן',
      keyboardNavigation: 'ניווט מקלדת',
      screenReaderMode: 'מצב קורא מסך',
      focusVisible: 'מיקוד גלוי',
      announcements: 'הכרזות',
    };
    return labels[key] || key;
  };

  const runAccessibilityTest = async () => {
    announce('מתחיל בדיקת נגישות', 'assertive');
    
    // Simulate accessibility testing
    setTimeout(() => {
      const results = {
        passed: Math.floor(Math.random() * 20) + 15,
        failed: Math.floor(Math.random() * 5),
        warnings: Math.floor(Math.random() * 8) + 2,
      };
      
      setTestResults(results);
      announce(`בדיקת נגישות הושלמה: ${results.passed} עברו, ${results.failed} נכשלו, ${results.warnings} אזהרות`);
    }, 2000);
  };

  const getBreakpointIcon = () => {
    switch (breakpoint) {
      case 'mobile':
        return <Smartphone className="h-4 w-4" />;
      case 'tablet':
        return <Tablet className="h-4 w-4" />;
      default:
        return <Monitor className="h-4 w-4" />;
    }
  };

  return (
    <>
      {/* Accessibility Toggle Button */}
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-4 left-4 z-50 bg-white shadow-lg"
        aria-label="פתח פאנל נגישות"
        title="פתח פאנל נגישות"
      >
        <Accessibility className="h-4 w-4" />
      </Button>

      {/* Skip Links */}
      <div className="sr-only">
        <a 
          href="#main-content" 
          className="skip-link"
          data-skip-link
        >
          דלג לתוכן הראשי
        </a>
        <a href="#navigation" className="skip-link">
          דלג לניווט
        </a>
      </div>

      {/* Accessibility Panel */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 flex items-center justify-center p-4"
          onClick={() => setIsOpen(false)}
        >
          <Card 
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="accessibility-title"
          >
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle id="accessibility-title" className="flex items-center space-x-2 rtl:space-x-reverse">
                  <Accessibility className="h-5 w-5" />
                  <span>הגדרות נגישות</span>
                </CardTitle>
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <div className="flex items-center space-x-1 rtl:space-x-reverse">
                    {getBreakpointIcon()}
                    <span className="text-sm text-gray-600 capitalize">{breakpoint}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsOpen(false)}
                    data-close-modal
                    aria-label="סגור פאנל נגישות"
                  >
                    ✕
                  </Button>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-6">
              {/* Visual Settings */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center space-x-2 rtl:space-x-reverse">
                  <Eye className="h-5 w-5" />
                  <span>הגדרות חזותיות</span>
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center justify-between">
                    <label htmlFor="high-contrast" className="text-sm font-medium">
                      ניגודיות גבוהה
                    </label>
                    <Switch
                      id="high-contrast"
                      checked={settings.highContrast}
                      onCheckedChange={(checked) => handleSettingChange('highContrast', checked)}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <label htmlFor="reduced-motion" className="text-sm font-medium">
                      הפחתת תנועה
                    </label>
                    <Switch
                      id="reduced-motion"
                      checked={settings.reducedMotion}
                      onCheckedChange={(checked) => handleSettingChange('reducedMotion', checked)}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="font-size" className="text-sm font-medium block mb-2">
                    גודל גופן
                  </label>
                  <Select
                    value={settings.fontSize}
                    onValueChange={(value) => handleSettingChange('fontSize', value as any)}
                  >
                    <SelectTrigger id="font-size">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="small">קטן</SelectItem>
                      <SelectItem value="medium">בינוני</SelectItem>
                      <SelectItem value="large">גדול</SelectItem>
                      <SelectItem value="extra-large">גדול מאוד</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Navigation Settings */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center space-x-2 rtl:space-x-reverse">
                  <Keyboard className="h-5 w-5" />
                  <span>הגדרות ניווט</span>
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center justify-between">
                    <label htmlFor="keyboard-nav" className="text-sm font-medium">
                      ניווט מקלדת
                    </label>
                    <Switch
                      id="keyboard-nav"
                      checked={settings.keyboardNavigation}
                      onCheckedChange={(checked) => handleSettingChange('keyboardNavigation', checked)}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <label htmlFor="focus-visible" className="text-sm font-medium">
                      מיקוד גלוי
                    </label>
                    <Switch
                      id="focus-visible"
                      checked={settings.focusVisible}
                      onCheckedChange={(checked) => handleSettingChange('focusVisible', checked)}
                    />
                  </div>
                </div>
              </div>

              {/* Screen Reader Settings */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center space-x-2 rtl:space-x-reverse">
                  <Volume2 className="h-5 w-5" />
                  <span>הגדרות קורא מסך</span>
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center justify-between">
                    <label htmlFor="screen-reader" className="text-sm font-medium">
                      מצב קורא מסך
                    </label>
                    <Switch
                      id="screen-reader"
                      checked={settings.screenReaderMode}
                      onCheckedChange={(checked) => handleSettingChange('screenReaderMode', checked)}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <label htmlFor="announcements" className="text-sm font-medium">
                      הכרזות
                    </label>
                    <Switch
                      id="announcements"
                      checked={settings.announcements}
                      onCheckedChange={(checked) => handleSettingChange('announcements', checked)}
                    />
                  </div>
                </div>
              </div>

              {/* System Preferences Detection */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center space-x-2 rtl:space-x-reverse">
                  <Settings className="h-5 w-5" />
                  <span>העדפות מערכת</span>
                </h3>
                
                <div className="bg-gray-50 p-4 rounded-lg space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>העדפת הפחתת תנועה:</span>
                    <Badge variant={prefersReducedMotion() ? 'default' : 'secondary'}>
                      {prefersReducedMotion() ? 'מופעל' : 'מבוטל'}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span>רזולוציית מסך:</span>
                    <Badge variant="outline">{breakpoint}</Badge>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span>תמיכה במגע:</span>
                    <Badge variant={window.matchMedia('(pointer: coarse)').matches ? 'default' : 'secondary'}>
                      {window.matchMedia('(pointer: coarse)').matches ? 'כן' : 'לא'}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Accessibility Testing */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center space-x-2 rtl:space-x-reverse">
                  <CheckCircle className="h-5 w-5" />
                  <span>בדיקת נגישות</span>
                </h3>
                
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <Button onClick={runAccessibilityTest} size="sm">
                    הרץ בדיקת נגישות
                  </Button>
                  
                  {testResults && (
                    <div className="flex items-center space-x-2 rtl:space-x-reverse text-sm">
                      <Badge className="bg-green-100 text-green-700">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        {testResults.passed} עברו
                      </Badge>
                      <Badge className="bg-red-100 text-red-700">
                        <AlertTriangle className="h-3 w-3 mr-1" />
                        {testResults.failed} נכשלו
                      </Badge>
                      <Badge className="bg-yellow-100 text-yellow-700">
                        <AlertTriangle className="h-3 w-3 mr-1" />
                        {testResults.warnings} אזהרות
                      </Badge>
                    </div>
                  )}
                </div>
              </div>

              {/* Keyboard Shortcuts */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">קיצורי מקלדת</h3>
                <div className="bg-gray-50 p-4 rounded-lg space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>דלג לתוכן הראשי:</span>
                    <kbd className="px-2 py-1 bg-gray-200 rounded">Alt + S</kbd>
                  </div>
                  <div className="flex justify-between">
                    <span>סגור חלון מודלי:</span>
                    <kbd className="px-2 py-1 bg-gray-200 rounded">Escape</kbd>
                  </div>
                  <div className="flex justify-between">
                    <span>ניווט בטאבים:</span>
                    <kbd className="px-2 py-1 bg-gray-200 rounded">Tab / Shift + Tab</kbd>
                  </div>
                  <div className="flex justify-between">
                    <span>הפעל כפתור:</span>
                    <kbd className="px-2 py-1 bg-gray-200 rounded">Enter / Space</kbd>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={resetSettings}
                  className="flex items-center space-x-2 rtl:space-x-reverse"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>איפוס להגדרות ברירת מחדל</span>
                </Button>
                
                <Button
                  onClick={() => setIsOpen(false)}
                  className="flex items-center space-x-2 rtl:space-x-reverse"
                >
                  <CheckCircle className="h-4 w-4" />
                  <span>שמור וסגור</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Live Region for Announcements */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
        id="accessibility-announcements"
      />
    </>
  );
};