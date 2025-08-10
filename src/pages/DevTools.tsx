import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { SidebarProvider } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import { toast } from '@/hooks/use-toast';
import { AlertCircle, CheckCircle, Loader2, Code, Database, Link as LinkIcon, Globe, Edit, Shield, Youtube, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import WordPressIntegrationPanel from '@/components/dev-tools/WordPressIntegrationPanel';
import WordPressPostTester from '@/components/dev-tools/WordPressPostTester';
import SecurityCheckPage from '@/components/security/SecurityCheckPage';
import DeveloperOnlyFeature from '@/components/social/DeveloperOnlyFeature';
import { ProcessingDiagnostics } from '@/components/dev-tools/ProcessingDiagnostics';
import { ThumbnailManager } from '@/components/thumbnail/ThumbnailManager';
import { SupabaseStatus } from '@/components/dev-tools/SupabaseStatus';
import { ManualArticleGenerator } from '@/components/dev-tools/ManualArticleGenerator';
import { YouTubeApiKeyDiagnostic } from '@/components/debug/YouTubeApiKeyDiagnostic';
import { AccessDiagnostic } from '@/components/debug/AccessDiagnostic';
import RLSToggle from '@/components/debug/RLSToggle';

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
      
      console.log(`Testing connection to: ${cleanUrl}`);
      
      // יצור credentials עבור Basic Auth
      const credentials = btoa(`${wpUsername}:${wpPassword}`);
      
      // בדיקת חיבור פשוטה ללא CORS - רק בדיקת אימות משתמש
      const userResponse = await fetch(`${cleanUrl}/wp-json/wp/v2/users/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Accept': 'application/json'
        }
      });

      console.log('Response status:', userResponse.status);

      if (userResponse.ok) {
        const userData = await userResponse.json();

        setConnectionStatus({
          success: true,
          status: userResponse.status,
          message: 'חיבור מוצלח! תוסף Basic Auth פועל כראוי',
          data: {
            userInfo: userData
          }
        });

        setTestResult(JSON.stringify({
          status: 'SUCCESS',
          userResponse: userData
        }, null, 2));

        toast({
          title: "חיבור מוצלח!",
          description: "WordPress Basic Auth פועל כראוי"
        });

      } else if (userResponse.status === 401) {
        throw new Error('שגיאת אימות - שם משתמש או סיסמה שגויים');
      } else if (userResponse.status === 403) {
        throw new Error('אין הרשאות מספקות - בדק הרשאות המשתמש');
      } else {
        const errorData = await userResponse.text();
        throw new Error(`HTTP ${userResponse.status}: ${errorData}`);
      }

    } catch (error: any) {
      console.error('WordPress connection failed:', error);
      
      let errorMessage = error.message;
      let suggestions = [];

      if (error.message.includes('Failed to fetch') || error.message.includes('CORS')) {
        errorMessage = 'שגיאת CORS - זה נורמלי בדפדפן. הקישור עשוי לעבוד בפועל';
        suggestions = [
          'בדק שתוסף Basic Auth מותקן ופעיל',
          'נסה לבדוק את הכתובת ישירות בדפדפן: ' + wpUrl + '/wp-json/wp/v2/',
          'השגיאה CORS לא אומרת שהחיבור לא עובד'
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
          'וודא ש-REST API מופעל ב-WordPress'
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
        title: "חיבור נכשל",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <DeveloperOnlyFeature>
      <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-gray-800 flex-1 flex flex-col">
        <header className="h-16 border-b border-gray-700 bg-black/50 backdrop-blur-md flex items-center justify-between px-6">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center">
              <Code className="w-6 h-6 mr-2" />
              Developer Tools
            </h1>
            <p className="text-sm text-gray-300">Security checks, connection testing & system development</p>
          </div>
        </header>

        <main className="flex-1 p-6 space-y-6">
          {/* Quick Navigation */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <Link to="/dev-tools/website-analysis">
              <Card className="bg-gray-800/50 backdrop-blur-md border-gray-700 hover:bg-gray-700/50 transition-all cursor-pointer">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-3">
                    <Globe className="w-8 h-8 text-blue-400" />
                    <div>
                      <h3 className="text-white font-semibold">Website Analysis</h3>
                      <p className="text-gray-300 text-sm">Test original website analysis</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
            
            <Link to="/smart-youtube-recommendations">
              <Card className="bg-gray-800/50 backdrop-blur-md border-gray-700 hover:bg-gray-700/50 transition-all cursor-pointer">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-3">
                    <Youtube className="w-8 h-8 text-red-400" />
                    <div>
                      <h3 className="text-white font-semibold">Smart YouTube Recommendations</h3>
                      <p className="text-gray-300 text-sm">Enhanced AI-powered channel discovery</p>
                    </div>
                    <Sparkles className="w-5 h-5 text-yellow-400" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          </div>

          {/* Supabase Status Checker */}
          <SupabaseStatus />
          {/* Manual Article Generator */}
          <ManualArticleGenerator />
          {/* Video Processing Diagnostics */}
          <ProcessingDiagnostics />

          {/* Security Check Panel */}
          <Card className="bg-gray-800/50 backdrop-blur-md border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Shield className="w-5 h-5 mr-2" />
                Security Monitoring
              </CardTitle>
              <CardDescription className="text-gray-300">
                Customer data isolation verification and emergency controls
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SecurityCheckPage />
            </CardContent>
          </Card>

          {/* WordPress Integration Panel */}
          <WordPressIntegrationPanel />

          {/* NEW: WordPress POST Tester */}
          <WordPressPostTester />

          {/* Thumbnail Manager */}
          <ThumbnailManager />

          {/* NEW: YouTube API Key Diagnostic */}
          <YouTubeApiKeyDiagnostic />

          {/* NEW: Access Diagnostic */}
          <AccessDiagnostic />

          {/* NEW: RLS Toggle System */}
          <Card className="bg-gray-800/50 backdrop-blur-md border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Shield className="w-5 h-5 mr-2" />
                RLS Toggle System
              </CardTitle>
              <CardDescription className="text-gray-300">
                Toggle Row Level Security globally for testing and debugging
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RLSToggle />
            </CardContent>
          </Card>

          {/* WordPress Simple Connection Test */}
          <Card className="bg-gray-800/50 backdrop-blur-md border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Database className="w-5 h-5 mr-2" />
                חיבור WordPress - בדיקה פשוטה
              </CardTitle>
              <CardDescription className="text-gray-300">
                בדיקת חיבור פשוטה ללא בדיקות אבטחה מורכבות
              </CardDescription>
            </CardHeader>
            
            <CardContent className="space-y-4">
              {/* הוראות התקנה */}
              <div className="bg-blue-600/20 border-blue-500/30 rounded-lg p-4">
                <h3 className="text-blue-300 font-medium mb-2 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-2" />
                  הוראות התקנת תוסף Basic Auth
                </h3>
                <ol className="text-sm text-blue-200 space-y-1 list-decimal list-inside">
                  <li>הורד את התוסף מ: <a href="https://github.com/WP-API/Basic-Auth" target="_blank" rel="noopener noreferrer" className="underline text-blue-300 hover:text-blue-200">GitHub</a></li>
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
                    className="bg-gray-700/50 border-gray-600 text-white placeholder:text-gray-400 focus:border-blue-500"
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
                    className="bg-gray-700/50 border-gray-600 text-white placeholder:text-gray-400 focus:border-blue-500"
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
                  className="bg-gray-700/50 border-gray-600 text-white placeholder:text-gray-400 focus:border-blue-500"
                />
              </div>

              <Button
                onClick={testWordPressConnection}
                disabled={isConnecting}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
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
                    ? 'bg-green-600/20 border-green-500/30' 
                    : 'bg-red-600/20 border-red-500/30'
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
                    connectionStatus.success ? 'text-green-200' : 'text-red-200'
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
                    className="bg-gray-900/50 border-gray-600 text-gray-200 font-mono text-xs"
                    rows={10}
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      </div>
    </DeveloperOnlyFeature>
  );
};

export default DevTools;
