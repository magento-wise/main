
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import { toast } from '@/hooks/use-toast';
import { AlertCircle, CheckCircle, Loader2, Code, Database, Link as LinkIcon, Globe, Edit } from 'lucide-react';
import WordPressIntegrationPanel from '@/components/dev-tools/WordPressIntegrationPanel';

interface ConnectionResult {
  success: boolean;
  status?: number;
  message?: string;
  data?: any;
  error?: string;
}

const DevTools = () => {
  const [wpUrl, setWpUrl] = useState('');
  const [wpUsername, setWpUsername] = useState('');
  const [wpPassword, setWpPassword] = useState('');
  const [connectionStatus, setConnectionStatus] = useState<ConnectionResult | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [testResult, setTestResult] = useState('');

  const testWordPressConnection = async () => {
    if (!wpUrl || !wpUsername || !wpPassword) {
      toast({
        title: "שגיאה",
        description: "אנא מלא את כל השדות הנדרשים",
        variant: "destructive"
      });
      return;
    }

    setIsConnecting(true);
    setConnectionStatus(null);
    setTestResult('');

    try {
      console.log('Testing WordPress Basic Auth connection...');
      
      // נקה URL ונוודא שהוא תקין
      const cleanUrl = wpUrl.replace(/\/$/, '');
      const apiUrl = `${cleanUrl}/wp-json/wp/v2`;
      
      // יצור credentials עבור Basic Auth
      const credentials = btoa(`${wpUsername}:${wpPassword}`);
      
      console.log(`Testing connection to: ${apiUrl}`);
      
      // בדיקת חיבור בסיסית
      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        mode: 'cors'
      });

      console.log('Response status:', response.status);
      console.log('Response headers:', Object.fromEntries(response.headers.entries()));

      const responseText = await response.text();
      let responseData;
      
      try {
        responseData = JSON.parse(responseText);
      } catch {
        responseData = responseText;
      }

      if (response.ok) {
        // בדיקת אימות משתמש
        const userResponse = await fetch(`${apiUrl}/users/me`, {
          method: 'GET',
          headers: {
            'Authorization': `Basic ${credentials}`,
            'Accept': 'application/json'
          },
          mode: 'cors'
        });

        const userData = await userResponse.json();

        setConnectionStatus({
          success: true,
          status: response.status,
          message: 'חיבור מוצלח! תוסף Basic Auth פועל כראוי',
          data: {
            apiInfo: responseData,
            userInfo: userData
          }
        });

        setTestResult(JSON.stringify({
          status: 'SUCCESS',
          apiResponse: responseData,
          userResponse: userData
        }, null, 2));

        toast({
          title: "חיבור מוצלח! ✅",
          description: "WordPress Basic Auth פועל כראוי"
        });

      } else {
        throw new Error(`HTTP ${response.status}: ${responseData?.message || response.statusText}`);
      }

    } catch (error: any) {
      console.error('WordPress connection failed:', error);
      
      let errorMessage = error.message;
      let suggestions = [];

      if (error.message.includes('Failed to fetch') || error.message.includes('CORS')) {
        errorMessage = 'שגיאת CORS - האתר חוסם בקשות מדומיינים חיצוניים';
        suggestions = [
          'וודא שתוסף Basic Auth מותקן ופעיל',
          'בדק הגדרות CORS באתר WordPress',
          'פנה למפתח האתר לפתרון בעיית CORS'
        ];
      } else if (error.message.includes('401')) {
        errorMessage = 'שגיאת אימות - שם משתמש או סיסמה שגויים';
        suggestions = [
          'בדק שם משתמש וסיסמה',
          'וודא שתוסף Basic Auth מותקן',
          'בדק הרשאות המשתמש ב-WordPress'
        ];
      } else if (error.message.includes('404')) {
        errorMessage = 'WordPress REST API לא נמצא';
        suggestions = [
          'בדק את כתובת האתר',
          'וודא ש-REST API מופעל ב-WordPress',
          'בדק שהאתר פועל כראוי'
        ];
      }

      setConnectionStatus({
        success: false,
        status: error.status,
        error: errorMessage,
        message: suggestions.join('\n')
      });

      setTestResult(JSON.stringify({
        status: 'ERROR',
        error: errorMessage,
        suggestions: suggestions
      }, null, 2));

      toast({
        title: "חיבור נכשל ❌",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AppSidebar />
        
        <div className="flex-1 flex flex-col">
          <header className="h-16 border-b border-white/10 bg-slate-900/50 backdrop-blur-md flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-white hover:bg-white/10" />
              <div>
                <h1 className="text-2xl font-bold text-white flex items-center">
                  <Code className="w-6 h-6 mr-2" />
                  כלי פיתוח
                </h1>
                <p className="text-sm text-gray-300">בדיקות חיבור ופיתוח מערכת</p>
              </div>
            </div>
          </header>

          <main className="flex-1 p-6 space-y-6">
            {/* WordPress Integration Panel */}
            <WordPressIntegrationPanel />

            {/* WordPress Basic Auth Connection */}
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <Database className="w-5 h-5 mr-2" />
                  חיבור WordPress - Basic Auth
                </CardTitle>
                <CardDescription className="text-gray-300">
                  בדיקת חיבור באמצעות תוסף Basic Auth של WordPress
                </CardDescription>
              </CardHeader>
              
              <CardContent className="space-y-4">
                {/* הוראות התקנה */}
                <div className="bg-blue-500/10 border-blue-500/20 rounded-lg p-4">
                  <h3 className="text-blue-400 font-medium mb-2 flex items-center">
                    <AlertCircle className="w-4 h-4 mr-2" />
                    הוראות התקנת תוסף Basic Auth
                  </h3>
                  <ol className="text-sm text-blue-300 space-y-1 list-decimal list-inside">
                    <li>הורד את התוסף מ: <a href="https://github.com/WP-API/Basic-Auth" target="_blank" rel="noopener noreferrer" className="underline">GitHub</a></li>
                    <li>התחבר לממשק הניהול של WordPress</li>
                    <li>עבור ל"תוספים" ולחץ "הוסף חדש"</li>
                    <li>בחר "העלה תוסף" ובחר את הקובץ שהורדת</li>
                    <li>התקן והפעל את התוסף</li>
                  </ol>
                </div>

                {/* טופס חיבור */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="wpUrl" className="text-white">כתובת אתר WordPress</Label>
                    <Input
                      id="wpUrl"
                      type="url"
                      placeholder="https://example.com"
                      value={wpUrl}
                      onChange={(e) => setWpUrl(e.target.value)}
                      className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="wpUsername" className="text-white">שם משתמש</Label>
                    <Input
                      id="wpUsername"
                      type="text"
                      placeholder="admin"
                      value={wpUsername}
                      onChange={(e) => setWpUsername(e.target.value)}
                      className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="wpPassword" className="text-white">סיסמה</Label>
                  <Input
                    id="wpPassword"
                    type="password"
                    placeholder="סיסמת המשתמש"
                    value={wpPassword}
                    onChange={(e) => setWpPassword(e.target.value)}
                    className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
                  />
                </div>

                <Button
                  onClick={testWordPressConnection}
                  disabled={isConnecting}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  {isConnecting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      בודק חיבור...
                    </>
                  ) : (
                    <>
                      <LinkIcon className="w-4 h-4 mr-2" />
                      בדק חיבור WordPress
                    </>
                  )}
                </Button>

                {/* תוצאות החיבור */}
                {connectionStatus && (
                  <div className={`p-4 rounded-lg ${
                    connectionStatus.success 
                      ? 'bg-green-500/10 border-green-500/20' 
                      : 'bg-red-500/10 border-red-500/20'
                  }`}>
                    <div className="flex items-center mb-2">
                      {connectionStatus.success ? (
                        <CheckCircle className="w-5 h-5 text-green-400 mr-2" />
                      ) : (
                        <AlertCircle className="w-5 h-5 text-red-400 mr-2" />
                      )}
                      <Badge variant={connectionStatus.success ? "default" : "destructive"}>
                        {connectionStatus.success ? 'מחובר' : 'שגיאה'}
                      </Badge>
                    </div>
                    <p className={`text-sm ${
                      connectionStatus.success ? 'text-green-300' : 'text-red-300'
                    }`}>
                      {connectionStatus.message || connectionStatus.error}
                    </p>
                  </div>
                )}

                {/* תוצאות מפורטות */}
                {testResult && (
                  <div>
                    <Label className="text-white">תוצאות מפורטות</Label>
                    <Textarea
                      value={testResult}
                      readOnly
                      className="bg-black/20 border-white/10 text-white font-mono text-xs"
                      rows={10}
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default DevTools;
