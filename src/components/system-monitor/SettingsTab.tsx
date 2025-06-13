
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Settings } from 'lucide-react';

export const SettingsTab = () => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Settings className="w-5 h-5 mr-2" />
          System Settings
        </CardTitle>
        <CardDescription className="text-gray-300">
          Configure monitoring and processing settings
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-center py-8 text-gray-400">
          Settings panel coming soon...
        </div>
      </CardContent>
    </Card>
  );
};
