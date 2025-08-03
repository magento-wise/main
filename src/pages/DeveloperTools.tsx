import React, { useState } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Code, 
  Youtube, 
  Database, 
  Settings, 
  Bug,
  Monitor,
  Wrench,
  Terminal
} from 'lucide-react';
import YouTubeMonitoringControls from '@/components/admin/YouTubeMonitoringControls';
import YouTubeDebugPanel from '@/components/admin/YouTubeDebugPanel';
import DeveloperManagement from '@/components/admin/DeveloperManagement';
import DevElementToggle from '@/components/dev-tools/DevElementToggle';

export const DeveloperTools: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  const currentPath = location.pathname.split('/dev-tools/')[1] || 'overview';
  const [activeTab, setActiveTab] = useState(currentPath);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    if (value === 'overview') {
      navigate('/dev-tools');
    } else {
      navigate(`/dev-tools/${value}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            DEVELOPER TOOLS
          </h1>
          <div className="text-xs text-green-500 font-medium mt-1">
            1/31 17:15 - Developer Tools Section Added - Kiro
          </div>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            כלי פיתוח ואבחון למערכת
          </p>
        </div>
        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <Badge variant="outline" className="bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
            כלי פיתוח
          </Badge>
          <Button variant="outline" size="sm">
            <Terminal className="h-4 w-4 mr-1" />
            לוגים
          </Button>
        </div>
      </div>

      <Routes>
        <Route path="/" element={<DeveloperToolsMain activeTab={activeTab} onTabChange={handleTabChange} />} />
        <Route path="/youtube-monitor" element={<YouTubeMonitorPage />} />
        <Route path="/database" element={<DatabaseToolsPage />} />
        <Route path="/developers" element={<DeveloperManagementPage />} />
      </Routes>
    </div>
  );
};

const DeveloperToolsMain: React.FC<{
  activeTab: string;
  onTabChange: (value: string) => void;
}> = ({ activeTab, onTabChange }) => {
  return (
    <Tabs value={activeTab} onValueChange={onTabChange} className="space-y-6">
      <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:grid-cols-none lg:flex">
        <TabsTrigger value="overview" className="flex items-center space-x-2 rtl:space-x-reverse">
          <Monitor className="h-4 w-4" />
          <span className="hidden sm:inline">סקירה</span>
        </TabsTrigger>
        <TabsTrigger value="youtube-monitor" className="flex items-center space-x-2 rtl:space-x-reverse">
          <Youtube className="h-4 w-4" />
          <span className="hidden sm:inline">YouTube Monitor</span>
        </TabsTrigger>
        <TabsTrigger value="database" className="flex items-center space-x-2 rtl:space-x-reverse">
          <Database className="h-4 w-4" />
          <span className="hidden sm:inline">מסד נתונים</span>
        </TabsTrigger>
        <TabsTrigger value="developers" className="flex items-center space-x-2 rtl:space-x-reverse">
          <Code className="h-4 w-4" />
          <span className="hidden sm:inline">מפתחים</span>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="overview" className="space-y-6">
        <DeveloperOverview />
      </TabsContent>

      <TabsContent value="youtube-monitor" className="space-y-6">
        <YouTubeMonitorPage />
      </TabsContent>

      <TabsContent value="database" className="space-y-6">
        <DatabaseToolsPage />
      </TabsContent>

      <TabsContent value="developers" className="space-y-6">
        <DeveloperManagementPage />
      </TabsContent>
    </Tabs>
  );
};

const YouTubeMonitorPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white">YouTube Monitoring System</h2>
        <Badge variant="outline" className="bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300">
          YouTube Tools
        </Badge>
      </div>
      
      <YouTubeMonitoringControls />
      <YouTubeDebugPanel />
    </div>
  );
};

const DeveloperOverview: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Dev Element Toggle - Only visible for yacov@ygl.co.il */}
      <DevElementToggle className="mb-4" />
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Youtube className="h-5 w-5" />
              YouTube Monitor
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              ניטור וניהול מערכת YouTube API
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Database Tools
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              כלי ניהול מסד נתונים
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Code className="h-5 w-5" />
              Developer Management
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              ניהול מפתחים וזכויות גישה
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

const DatabaseToolsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-white">Database Tools</h2>
      <Card>
        <CardHeader>
          <CardTitle>Database Management</CardTitle>
        </CardHeader>
        <CardContent>
          <p>Database tools coming soon...</p>
        </CardContent>
      </Card>
    </div>
  );
};

const DeveloperManagementPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-white">Developer Management</h2>
      <Card>
        <CardHeader>
          <CardTitle>Developer Management</CardTitle>
        </CardHeader>
        <CardContent>
          <p>Developer management tools coming soon...</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default DeveloperTools; 