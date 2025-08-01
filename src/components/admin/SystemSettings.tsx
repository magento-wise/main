import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { 
  Settings, 
  Save, 
  RefreshCw, 
  Shield, 
  Mail, 
  Globe,
  Database,
  Bell,
  Lock,
  AlertTriangle
} from 'lucide-react';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert';

interface SystemSetting {
  id: string;
  name: string;
  description: string;
  value: string | boolean | number;
  type: 'text' | 'boolean' | 'number' | 'email' | 'url';
  category: string;
  sensitive?: boolean;
}

const mockSettings: SystemSetting[] = [
  // General Settings
  {
    id: 'system_name',
    name: 'שם המערכת',
    description: 'השם שיוצג בממשק המשתמש',
    value: 'SalesTrick',
    type: 'text',
    category: 'general'
  },
  {
    id: 'system_url',
    name: 'כתובת המערכת',
    description: 'הכתובת הבסיסית של המערכת',
    value: 'https://your-domain.com',
    type: 'url',
    category: 'general'
  },
  {
    id: 'support_email',
    name: 'מייל תמיכה',
    description: 'כתובת מייל לפניות תמיכה',
    value: 'support@your-domain.com',
    type: 'email',
    category: 'general'
  },
  
  // Security Settings
  {
    id: 'session_timeout',
    name: 'זמן פקיעת סשן (דקות)',
    description: 'זמן עד לניתוק אוטומטי של משתמש',
    value: 60,
    type: 'number',
    category: 'security'
  },
  {
    id: 'require_2fa',
    name: 'חובת אימות דו-שלבי',
    description: 'האם לדרוש אימות דו-שלבי מכל המשתמשים',
    value: false,
    type: 'boolean',
    category: 'security'
  },
  {
    id: 'password_min_length',
    name: 'אורך סיסמה מינימלי',
    description: 'מספר תווים מינימלי בסיסמה',
    value: 8,
    type: 'number',
    category: 'security'
  },
  
  // Processing Settings
  {
    id: 'max_concurrent_processing',
    name: 'עיבוד מקסימלי במקביל',
    description: 'מספר שיחות מקסימלי לעיבוד במקביל',
    value: 10,
    type: 'number',
    category: 'processing'
  },
  {
    id: 'auto_delete_old_calls',
    name: 'מחיקה אוטומטית של שיחות ישנות',
    description: 'האם למחוק אוטומטית שיחות ישנות',
    value: true,
    type: 'boolean',
    category: 'processing'
  },
  {
    id: 'retention_days',
    name: 'ימי שמירה',
    description: 'מספר ימים לשמירת שיחות לפני מחיקה',
    value: 90,
    type: 'number',
    category: 'processing'
  },
  
  // Notifications
  {
    id: 'email_notifications',
    name: 'התראות מייל',
    description: 'שליחת התראות במייל',
    value: true,
    type: 'boolean',
    category: 'notifications'
  },
  {
    id: 'webhook_notifications',
    name: 'התראות Webhook',
    description: 'שליחת התראות דרך Webhooks',
    value: true,
    type: 'boolean',
    category: 'notifications'
  }
];

const categories = {
          general: { name: 'General', icon: Settings },
          security: { name: 'Security', icon: Shield },
      processing: { name: 'Processing', icon: Database },
    notifications: { name: 'Notifications', icon: Bell }
};

export const SystemSettings: React.FC = () => {
  const [settings, setSettings] = useState<SystemSetting[]>(mockSettings);
  const [hasChanges, setHasChanges] = useState(false);
  const [saving, setSaving] = useState(false);

  const updateSetting = (id: string, value: string | boolean | number) => {
    setSettings(prev => prev.map(setting => 
      setting.id === id ? { ...setting, value } : setting
    ));
    setHasChanges(true);
  };

  const handleSave = async () => {
    setSaving(true);
    // TODO: Implement actual save functionality
    await new Promise(resolve => setTimeout(resolve, 1000));
    setSaving(false);
    setHasChanges(false);
  };

  const handleReset = () => {
    setSettings(mockSettings);
    setHasChanges(false);
  };

  const renderSettingInput = (setting: SystemSetting) => {
    switch (setting.type) {
      case 'boolean':
        return (
          <Switch
            checked={setting.value as boolean}
            onCheckedChange={(checked) => updateSetting(setting.id, checked)}
          />
        );
      case 'number':
        return (
          <Input
            type="number"
            value={setting.value as number}
            onChange={(e) => updateSetting(setting.id, parseInt(e.target.value) || 0)}
            className="w-32"
          />
        );
      default:
        return (
          <Input
            type={setting.type}
            value={setting.value as string}
            onChange={(e) => updateSetting(setting.id, e.target.value)}
            className={setting.sensitive ? 'font-mono' : ''}
          />
        );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            System Settings
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Manage system settings, security and processing
          </p>
        </div>
        
        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          {hasChanges && (
            <Badge variant="outline" className="bg-yellow-50 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300">
              Unsaved Changes
            </Badge>
          )}
                      <Button variant="outline" onClick={handleReset} disabled={!hasChanges}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Reset
            </Button>
            <Button onClick={handleSave} disabled={!hasChanges || saving} className="dark-glow">
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Saving...' : 'Save Settings'}
            </Button>
        </div>
      </div>

      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Warning</AlertTitle>
        <AlertDescription>
          Changing system settings may affect system operation. 
          Make sure you understand the implications before saving.
        </AlertDescription>
      </Alert>

      {Object.entries(categories).map(([categoryKey, category]) => {
        const categorySettings = settings.filter(s => s.category === categoryKey);
        const CategoryIcon = category.icon;
        
        return (
          <Card key={categoryKey} className="dark-glow">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2 rtl:space-x-reverse">
                <CategoryIcon className="h-5 w-5" />
                <span>{category.name}</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {categorySettings.map((setting) => (
                  <div key={setting.id} className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-gray-700 last:border-b-0">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 rtl:space-x-reverse">
                        <h4 className="font-medium text-gray-900 dark:text-white">
                          {setting.name}
                        </h4>
                        {setting.sensitive && (
                          <Lock className="h-4 w-4 text-gray-400" />
                        )}
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        {setting.description}
                      </p>
                    </div>
                    <div className="flex-shrink-0 mr-4">
                      {renderSettingInput(setting)}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        );
      })}

      {/* Danger Zone */}
      <Card className="border-red-200 dark:border-red-800">
        <CardHeader>
          <CardTitle className="text-red-600 dark:text-red-400 flex items-center space-x-2 rtl:space-x-reverse">
            <AlertTriangle className="h-5 w-5" />
            <span>Danger Zone</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white">
                  System Reset
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Delete all data and restore system to default settings
                </p>
              </div>
              <Button variant="outline" className="text-red-600 border-red-600 hover:bg-red-50 dark:hover:bg-red-900/30">
                System Reset
              </Button>
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white">
                  ייצא נתונים
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  ייצא את כל נתוני המערכת לקובץ גיבוי
                </p>
              </div>
              <Button variant="outline">
                ייצא נתונים
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};