import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ReportGenerator } from '@/components/reports/ReportGenerator';
import { ReportTemplates } from '@/components/reports/ReportTemplates';
import { ScheduledReports } from '@/components/reports/ScheduledReports';
import { ReportHistory } from '@/components/reports/ReportHistory';
import { 
  FileText, 
  Calendar, 
  Settings, 
  History,
  Download,
  Mail,
  Plus
} from 'lucide-react';

export const Reports: React.FC = () => {
  const [activeTab, setActiveTab] = useState('generate');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">דוחות ויצוא</h1>
        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <Button>
            <Plus className="h-4 w-4 mr-1" />
            דוח חדש
          </Button>
          <Button variant="outline">
            <Mail className="h-4 w-4 mr-1" />
            שלח דוח
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="generate" className="flex items-center space-x-2 rtl:space-x-reverse">
            <FileText className="h-4 w-4" />
            <span>יצירת דוח</span>
          </TabsTrigger>
          <TabsTrigger value="templates" className="flex items-center space-x-2 rtl:space-x-reverse">
            <Settings className="h-4 w-4" />
            <span>תבניות</span>
          </TabsTrigger>
          <TabsTrigger value="scheduled" className="flex items-center space-x-2 rtl:space-x-reverse">
            <Calendar className="h-4 w-4" />
            <span>דוחות מתוזמנים</span>
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center space-x-2 rtl:space-x-reverse">
            <History className="h-4 w-4" />
            <span>היסטוריה</span>
          </TabsTrigger>
        </TabsList>

        <div className="mt-6">
          <TabsContent value="generate">
            <ReportGenerator />
          </TabsContent>
          
          <TabsContent value="templates">
            <ReportTemplates />
          </TabsContent>
          
          <TabsContent value="scheduled">
            <ScheduledReports />
          </TabsContent>
          
          <TabsContent value="history">
            <ReportHistory />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
};