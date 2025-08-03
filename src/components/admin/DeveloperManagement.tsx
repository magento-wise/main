
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Users, 
  Shield, 
  Key,
  Settings,
  UserPlus,
  UserMinus
} from 'lucide-react';

const DeveloperManagement: React.FC = () => {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Developer Management
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            ניהול מפתחים וזכויות גישה למערכת
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <UserPlus className="h-4 w-4 text-green-600" />
                <span className="font-medium">Add Developer</span>
              </div>
              <p className="text-sm text-gray-600 mb-3">
                הוסף מפתח חדש למערכת
              </p>
              <Button size="sm" variant="outline">
                Add Developer
              </Button>
            </Card>

            <Card className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Shield className="h-4 w-4 text-blue-600" />
                <span className="font-medium">Access Rights</span>
              </div>
              <p className="text-sm text-gray-600 mb-3">
                ניהול הרשאות וזכויות גישה
              </p>
              <Button size="sm" variant="outline">
                Manage Rights
              </Button>
            </Card>

            <Card className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Key className="h-4 w-4 text-purple-600" />
                <span className="font-medium">API Keys</span>
              </div>
              <p className="text-sm text-gray-600 mb-3">
                ניהול מפתחות API למפתחים
              </p>
              <Button size="sm" variant="outline">
                Manage Keys
              </Button>
            </Card>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            System Settings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <p className="font-medium">Developer Mode</p>
                <p className="text-sm text-gray-600">Enable advanced debugging features</p>
              </div>
              <Badge variant="outline">Enabled</Badge>
            </div>

            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <p className="font-medium">Log Level</p>
                <p className="text-sm text-gray-600">Set logging verbosity</p>
              </div>
              <Badge variant="outline">Debug</Badge>
            </div>

            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <p className="font-medium">Auto Refresh</p>
                <p className="text-sm text-gray-600">Auto-refresh debug panels</p>
              </div>
              <Badge variant="outline">Enabled</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DeveloperManagement;
