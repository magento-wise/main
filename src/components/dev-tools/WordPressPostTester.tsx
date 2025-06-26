
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { AlertCircle, CheckCircle, Loader2, Send, Info } from 'lucide-react';

interface PostTestResult {
  success: boolean;
  status?: number;
  response?: any;
  error?: string;
  errorType?: 'CORS' | 'AUTH' | 'PERMISSIONS' | 'NETWORK' | 'SERVER';
  testType: string;
}

const WordPressPostTester = () => {
  const [wpUrl, setWpUrl] = useState('https://social-ninja.co');
  const [wpUsername, setWpUsername] = useState('');
  const [wpPassword, setWpPassword] = useState('');
  const [postTitle, setPostTitle] = useState('Test Post - בדיקת חיבור');
  const [postContent, setPostContent] = useState('זהו פוסט בדיקה לוודא שה-API של WordPress עובד כראוי.');
  const [testing, setTesting] = useState(false);
  const [testResults, setTestResults] = useState<PostTestResult[]>([]);

  const runPostTest = async () => {
    if (!wpUrl || !wpUsername || !wpPassword) {
      toast({
        title: "שגיאה",
        description: "אנא מלא את כל השדות הנדרשים",
        variant: "destructive"
      });
      return;
    }

    setTesting(true);
    setTestResults([]);

    const tests: PostTestResult[] = [];

    try {
      console.log('🧪 Starting WordPress POST API tests...');
      
      // Clean URL
      const cleanUrl = wpUrl.replace(/\/$/, '');
      const credentials = btoa(`${wpUsername}:${wpPassword}`);

      // Test 1: Basic authentication check first
      console.log('Test 1: Basic authentication check');
      try {
        const authResponse = await fetch(`${cleanUrl}/wp-json/wp/v2/users/me`, {
          method: 'GET',
          headers: {
            'Authorization': `Basic ${credentials}`,
            'Accept': 'application/json'
          }
        });

        if (authResponse.ok) {
          const userData = await authResponse.json();
          tests.push({
            success: true,
            status: authResponse.status,
            response: userData,
            testType: 'Authentication Check'
          });
          console.log('✅ Authentication successful');
        } else {
          tests.push({
            success: false,
            status: authResponse.status,
            error: `Authentication failed: ${authResponse.status}`,
            errorType: authResponse.status === 401 ? 'AUTH' : 'PERMISSIONS',
            testType: 'Authentication Check'
          });
          console.log('❌ Authentication failed');
        }
      } catch (authError: any) {
        tests.push({
          success: false,
          error: `Authentication network error: ${authError.message}`,
          errorType: 'NETWORK',
          testType: 'Authentication Check'
        });
        console.log('❌ Authentication network error:', authError);
      }

      // Test 2: Draft post creation
      console.log('Test 2: Creating draft post');
      try {
        const draftPostData = {
          title: postTitle,
          content: postContent,
          status: 'draft'
        };

        const draftResponse = await fetch(`${cleanUrl}/wp-json/wp/v2/posts`, {
          method: 'POST',
          headers: {
            'Authorization': `Basic ${credentials}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify(draftPostData)
        });

        if (draftResponse.ok) {
          const draftPost = await draftResponse.json();
          tests.push({
            success: true,
            status: draftResponse.status,
            response: draftPost,
            testType: 'Draft Post Creation'
          });
          console.log('✅ Draft post created successfully:', draftPost.id);
        } else {
          const errorData = await draftResponse.text();
          tests.push({
            success: false,
            status: draftResponse.status,
            error: `Draft post creation failed: ${draftResponse.status} - ${errorData}`,
            errorType: draftResponse.status === 403 ? 'PERMISSIONS' : 'SERVER',
            testType: 'Draft Post Creation'
          });
          console.log('❌ Draft post creation failed:', draftResponse.status, errorData);
        }
      } catch (draftError: any) {
        tests.push({
          success: false,
          error: `Draft post network error: ${draftError.message}`,
          errorType: draftError.message.includes('fetch') ? 'CORS' : 'NETWORK',
          testType: 'Draft Post Creation'
        });
        console.log('❌ Draft post network error:', draftError);
      }

      // Test 3: Check user capabilities
      console.log('Test 3: Checking user capabilities');
      try {
        const capabilitiesResponse = await fetch(`${cleanUrl}/wp-json/wp/v2/users/me?context=edit`, {
          method: 'GET',
          headers: {
            'Authorization': `Basic ${credentials}`,
            'Accept': 'application/json'
          }
        });

        if (capabilitiesResponse.ok) {
          const userData = await capabilitiesResponse.json();
          tests.push({
            success: true,
            status: capabilitiesResponse.status,
            response: userData,
            testType: 'User Capabilities Check'
          });
          console.log('✅ User capabilities retrieved:', userData.capabilities);
        } else {
          tests.push({
            success: false,
            status: capabilitiesResponse.status,
            error: `Capabilities check failed: ${capabilitiesResponse.status}`,
            errorType: 'PERMISSIONS',
            testType: 'User Capabilities Check'
          });
        }
      } catch (capError: any) {
        tests.push({
          success: false,
          error: `Capabilities network error: ${capError.message}`,
          errorType: 'NETWORK',
          testType: 'User Capabilities Check'
        });
      }

      // Test 4: OPTIONS request (CORS preflight)
      console.log('Test 4: CORS preflight check');
      try {
        const optionsResponse = await fetch(`${cleanUrl}/wp-json/wp/v2/posts`, {
          method: 'OPTIONS',
          headers: {
            'Access-Control-Request-Method': 'POST',
            'Access-Control-Request-Headers': 'Authorization, Content-Type'
          }
        });

        tests.push({
          success: optionsResponse.ok,
          status: optionsResponse.status,
          response: Object.fromEntries(optionsResponse.headers.entries()),
          testType: 'CORS Preflight Check'
        });
        console.log('CORS preflight result:', optionsResponse.status);
      } catch (corsError: any) {
        tests.push({
          success: false,
          error: `CORS preflight error: ${corsError.message}`,
          errorType: 'CORS',
          testType: 'CORS Preflight Check'
        });
      }

      setTestResults(tests);

      // Show summary
      const successfulTests = tests.filter(t => t.success).length;
      const totalTests = tests.length;
      
      if (successfulTests === totalTests) {
        toast({
          title: "כל הבדיקות עברו בהצלחה! ✅",
          description: "ה-WordPress API עובד כראוי"
        });
      } else {
        toast({
          title: `${successfulTests}/${totalTests} בדיקות עברו`,
          description: "יש בעיות שצריך לפתור",
          variant: "destructive"
        });
      }

    } catch (error: any) {
      console.error('❌ Post test failed:', error);
      toast({
        title: "בדיקה נכשלה",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setTesting(false);
    }
  };

  const getResultBadge = (result: PostTestResult) => {
    if (result.success) {
      return <Badge className="bg-green-500/20 text-green-400 border-green-500/20">הצליח</Badge>;
    }
    
    const colors = {
      'CORS': 'bg-orange-500/20 text-orange-400 border-orange-500/20',
      'AUTH': 'bg-red-500/20 text-red-400 border-red-500/20',
      'PERMISSIONS': 'bg-yellow-500/20 text-yellow-400 border-yellow-500/20',
      'NETWORK': 'bg-blue-500/20 text-blue-400 border-blue-500/20',
      'SERVER': 'bg-purple-500/20 text-purple-400 border-purple-500/20'
    };
    
    const colorClass = result.errorType ? colors[result.errorType] : 'bg-gray-500/20 text-gray-400 border-gray-500/20';
    return <Badge className={colorClass}>נכשל - {result.errorType}</Badge>;
  };

  const getSolution = (result: PostTestResult) => {
    if (result.success) return null;

    const solutions = {
      'CORS': 'הוסף CORS headers לשרת או השתמש ב-proxy',
      'AUTH': 'בדוק שם משתמש וסיסמה, וודא שתוסף Basic Auth מותקן',
      'PERMISSIONS': 'המשתמש צריך הרשאות publish_posts',
      'NETWORK': 'בדוק חיבור אינטרנט וזמינות השרת',
      'SERVER': 'שגיאת שרת WordPress - בדוק לוגים'
    };

    return result.errorType ? solutions[result.errorType] : 'שגיאה לא מזוהה';
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Send className="w-5 h-5 mr-2" />
          בדיקת POST ל-WordPress API
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div className="bg-blue-500/10 border-blue-500/20 rounded-lg p-4">
          <div className="flex items-center text-blue-400 mb-2">
            <Info className="w-4 h-4 mr-2" />
            <span className="font-medium">בדיקה מתקדמת</span>
          </div>
          <p className="text-sm text-blue-300">
            הכלי הזה יבצע מספר בדיקות לזיהוי הבעיה המדויקת: אימות, הרשאות, CORS, ויצירת פוסט
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="wpUrl" className="text-white">כתובת WordPress</Label>
            <Input
              id="wpUrl"
              type="url"
              value={wpUrl}
              onChange={(e) => setWpUrl(e.target.value)}
              className="bg-white/10 border-white/20 text-white"
            />
          </div>
          
          <div>
            <Label htmlFor="wpUsername" className="text-white">שם משתמש</Label>
            <Input
              id="wpUsername"
              type="text"
              value={wpUsername}
              onChange={(e) => setWpUsername(e.target.value)}
              className="bg-white/10 border-white/20 text-white"
            />
          </div>
        </div>

        <div>
          <Label htmlFor="wpPassword" className="text-white">סיסמה</Label>
          <Input
            id="wpPassword"
            type="password"
            value={wpPassword}
            onChange={(e) => setWpPassword(e.target.value)}
            className="bg-white/10 border-white/20 text-white"
          />
        </div>

        <div>
          <Label htmlFor="postTitle" className="text-white">כותרת הפוסט לבדיקה</Label>
          <Input
            id="postTitle"
            type="text"
            value={postTitle}
            onChange={(e) => setPostTitle(e.target.value)}
            className="bg-white/10 border-white/20 text-white"
          />
        </div>

        <div>
          <Label htmlFor="postContent" className="text-white">תוכן הפוסט לבדיקה</Label>
          <Textarea
            id="postContent"
            value={postContent}
            onChange={(e) => setPostContent(e.target.value)}
            className="bg-white/10 border-white/20 text-white"
            rows={3}
          />
        </div>

        <Button
          onClick={runPostTest}
          disabled={testing}
          className="w-full bg-blue-600 hover:bg-blue-700"
        >
          {testing ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              מבצע בדיקות...
            </>
          ) : (
            <>
              <Send className="w-4 h-4 mr-2" />
              הרץ בדיקת POST מלאה
            </>
          )}
        </Button>

        {testResults.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-white font-semibold">תוצאות הבדיקות:</h3>
            
            {testResults.map((result, index) => (
              <div key={index} className="bg-white/5 rounded-lg p-4 border border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-white font-medium">{result.testType}</span>
                  {getResultBadge(result)}
                </div>
                
                {result.status && (
                  <p className="text-sm text-gray-300 mb-1">
                    Status Code: {result.status}
                  </p>
                )}
                
                {result.error && (
                  <p className="text-sm text-red-300 mb-2">{result.error}</p>
                )}
                
                {!result.success && getSolution(result) && (
                  <div className="bg-yellow-500/10 border border-yellow-500/20 rounded p-2 mt-2">
                    <p className="text-sm text-yellow-300">
                      <strong>פתרון מוצע:</strong> {getSolution(result)}
                    </p>
                  </div>
                )}
                
                {result.response && (
                  <details className="mt-2">
                    <summary className="text-sm text-gray-400 cursor-pointer hover:text-gray-300">
                      הצג תגובה מפורטת
                    </summary>
                    <pre className="text-xs text-gray-300 bg-black/20 p-2 rounded mt-1 overflow-auto max-h-32">
                      {JSON.stringify(result.response, null, 2)}
                    </pre>
                  </details>
                )}
              </div>
            ))}

            {/* Summary Analysis */}
            <div className="bg-slate-500/10 border border-slate-500/20 rounded-lg p-4 mt-4">
              <h4 className="text-white font-semibold mb-2">סיכום אבחון:</h4>
              {testResults.some(r => r.success && r.testType === 'Authentication Check') ? (
                <p className="text-green-400 text-sm mb-2">✅ האימות עובד - הסיסמה נכונה</p>
              ) : (
                <p className="text-red-400 text-sm mb-2">❌ בעיה באימות - בדוק שם משתמש וסיסמה</p>
              )}
              
              {testResults.some(r => r.success && r.testType === 'Draft Post Creation') ? (
                <p className="text-green-400 text-sm mb-2">✅ יצירת פוסט עובדת - ה-API פעיל</p>
              ) : (
                <p className="text-red-400 text-sm mb-2">❌ יצירת פוסט נכשלה - בעיה בהרשאות או CORS</p>
              )}
              
              {testResults.find(r => r.errorType === 'CORS') && (
                <p className="text-orange-400 text-sm">⚠️ זוהתה בעיית CORS - הבעיה בארכיטקטורת התקשורת, לא בסיסמה</p>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default WordPressPostTester;
