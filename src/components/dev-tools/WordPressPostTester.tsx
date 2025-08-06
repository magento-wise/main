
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
          const draftResult = await draftResponse.json();
          tests.push({
            success: true,
            status: draftResponse.status,
            response: draftResult,
            testType: 'Draft Post Creation'
          });
          console.log('✅ Draft post created successfully');
        } else {
          const errorData = await draftResponse.text();
          tests.push({
            success: false,
            status: draftResponse.status,
            error: `Draft creation failed: ${draftResponse.status} - ${errorData}`,
            errorType: draftResponse.status === 401 ? 'AUTH' : draftResponse.status === 403 ? 'PERMISSIONS' : 'SERVER',
            testType: 'Draft Post Creation'
          });
          console.log('❌ Draft creation failed:', draftResponse.status);
        }
      } catch (draftError: any) {
        tests.push({
          success: false,
          error: `Draft creation network error: ${draftError.message}`,
          errorType: 'NETWORK',
          testType: 'Draft Post Creation'
        });
        console.log('❌ Draft creation network error:', draftError);
      }

      // Test 3: Published post creation
      console.log('Test 3: Creating published post');
      try {
        const publishedPostData = {
          title: `${postTitle} - Published`,
          content: `${postContent}\n\nThis is a published test post.`,
          status: 'publish'
        };

        const publishedResponse = await fetch(`${cleanUrl}/wp-json/wp/v2/posts`, {
          method: 'POST',
          headers: {
            'Authorization': `Basic ${credentials}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify(publishedPostData)
        });

        if (publishedResponse.ok) {
          const publishedResult = await publishedResponse.json();
          tests.push({
            success: true,
            status: publishedResponse.status,
            response: publishedResult,
            testType: 'Published Post Creation'
          });
          console.log('✅ Published post created successfully');
        } else {
          const errorData = await publishedResponse.text();
          tests.push({
            success: false,
            status: publishedResponse.status,
            error: `Published post creation failed: ${publishedResponse.status} - ${errorData}`,
            errorType: publishedResponse.status === 401 ? 'AUTH' : publishedResponse.status === 403 ? 'PERMISSIONS' : 'SERVER',
            testType: 'Published Post Creation'
          });
          console.log('❌ Published post creation failed:', publishedResponse.status);
        }
      } catch (publishedError: any) {
        tests.push({
          success: false,
          error: `Published post creation network error: ${publishedError.message}`,
          errorType: 'NETWORK',
          testType: 'Published Post Creation'
        });
        console.log('❌ Published post creation network error:', publishedError);
      }

      // Test 4: Categories endpoint check
      console.log('Test 4: Categories endpoint check');
      try {
        const categoriesResponse = await fetch(`${cleanUrl}/wp-json/wp/v2/categories`, {
          method: 'GET',
          headers: {
            'Authorization': `Basic ${credentials}`,
            'Accept': 'application/json'
          }
        });

        if (categoriesResponse.ok) {
          const categoriesData = await categoriesResponse.json();
          tests.push({
            success: true,
            status: categoriesResponse.status,
            response: categoriesData,
            testType: 'Categories Endpoint'
          });
          console.log('✅ Categories endpoint accessible');
        } else {
          tests.push({
            success: false,
            status: categoriesResponse.status,
            error: `Categories endpoint failed: ${categoriesResponse.status}`,
            errorType: 'PERMISSIONS',
            testType: 'Categories Endpoint'
          });
          console.log('❌ Categories endpoint failed');
        }
      } catch (categoriesError: any) {
        tests.push({
          success: false,
          error: `Categories endpoint network error: ${categoriesError.message}`,
          errorType: 'NETWORK',
          testType: 'Categories Endpoint'
        });
        console.log('❌ Categories endpoint network error:', categoriesError);
      }

      setTestResults(tests);

      // Show summary toast
      const successCount = tests.filter(t => t.success).length;
      const totalTests = tests.length;
      
      if (successCount === totalTests) {
        toast({
          title: "All Tests Passed! ✅",
          description: `All ${totalTests} WordPress API tests completed successfully.`
        });
      } else {
        toast({
          title: "Tests Completed",
          description: `${successCount}/${totalTests} tests passed. Check results for details.`,
          variant: "destructive"
        });
      }

    } catch (error: any) {
      console.error('Test suite failed:', error);
      toast({
        title: "Test Suite Failed ❌",
        description: error.message || "An unexpected error occurred during testing.",
        variant: "destructive"
      });
    } finally {
      setTesting(false);
    }
  };

  const getResultBadge = (result: PostTestResult) => {
    if (result.success) {
      return <Badge className="bg-green-600 text-white">Passed</Badge>;
    }
    
    switch (result.errorType) {
      case 'CORS':
        return <Badge variant="destructive">CORS Error</Badge>;
      case 'AUTH':
        return <Badge variant="destructive">Auth Error</Badge>;
      case 'PERMISSIONS':
        return <Badge variant="destructive">Permissions</Badge>;
      case 'NETWORK':
        return <Badge variant="destructive">Network</Badge>;
      case 'SERVER':
        return <Badge variant="destructive">Server Error</Badge>;
      default:
        return <Badge variant="destructive">Failed</Badge>;
    }
  };

  const getSolution = (result: PostTestResult) => {
    switch (result.errorType) {
      case 'CORS':
        return "Install and configure the Basic Auth plugin on your WordPress site.";
      case 'AUTH':
        return "Check your username and password. Ensure Basic Auth plugin is active.";
      case 'PERMISSIONS':
        return "Verify user has 'publish_posts' capability in WordPress.";
      case 'NETWORK':
        return "Check your internet connection and WordPress site accessibility.";
      case 'SERVER':
        return "WordPress site may be experiencing issues. Try again later.";
      default:
        return "Check WordPress site configuration and plugin setup.";
    }
  };

  return (
    <Card className="bg-gray-800/50 backdrop-blur-md border-gray-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Send className="w-5 h-5 mr-2" />
          WordPress POST API Tester
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Test Configuration */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-white">Test Configuration</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="testWpUrl" className="text-white">WordPress URL</Label>
              <Input
                id="testWpUrl"
                type="url"
                placeholder="https://your-site.com"
                value={wpUrl}
                onChange={(e) => setWpUrl(e.target.value)}
                className="bg-gray-700/50 border-gray-600 text-white placeholder:text-gray-400 focus:border-blue-500"
              />
            </div>
            
            <div>
              <Label htmlFor="testWpUsername" className="text-white">Username</Label>
              <Input
                id="testWpUsername"
                type="text"
                placeholder="admin"
                value={wpUsername}
                onChange={(e) => setWpUsername(e.target.value)}
                className="bg-gray-700/50 border-gray-600 text-white placeholder:text-gray-400 focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="testWpPassword" className="text-white">Password</Label>
            <Input
              id="testWpPassword"
              type="password"
              placeholder="Your WordPress password"
              value={wpPassword}
              onChange={(e) => setWpPassword(e.target.value)}
              className="bg-gray-700/50 border-gray-600 text-white placeholder:text-gray-400 focus:border-blue-500"
            />
          </div>

          <div>
            <Label htmlFor="testPostTitle" className="text-white">Test Post Title</Label>
            <Input
              id="testPostTitle"
              type="text"
              placeholder="Test Post - בדיקת חיבור"
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              className="bg-gray-700/50 border-gray-600 text-white placeholder:text-gray-400 focus:border-blue-500"
            />
          </div>

          <div>
            <Label htmlFor="testPostContent" className="text-white">Test Post Content</Label>
            <Textarea
              id="testPostContent"
              placeholder="זהו פוסט בדיקה לוודא שה-API של WordPress עובד כראוי."
              value={postContent}
              onChange={(e) => setPostContent(e.target.value)}
              className="bg-gray-700/50 border-gray-600 text-white placeholder:text-gray-400 focus:border-blue-500 min-h-[100px]"
            />
          </div>

          <Button
            onClick={runPostTest}
            disabled={testing}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {testing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Running Tests...
              </>
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Run POST API Tests
              </>
            )}
          </Button>
        </div>

        {/* Test Results */}
        {testResults.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-white">Test Results</h3>
            
            <div className="space-y-3">
              {testResults.map((result, index) => (
                <Card key={index} className={`p-4 ${
                  result.success 
                    ? 'bg-green-900/20 border-green-700/30' 
                    : 'bg-red-900/20 border-red-700/30'
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      {result.success ? (
                        <CheckCircle className="w-4 h-4 text-green-400" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-red-400" />
                      )}
                      <span className="font-medium text-white">{result.testType}</span>
                    </div>
                    {getResultBadge(result)}
                  </div>
                  
                  {result.success ? (
                    <div className="text-sm text-gray-300">
                      <p><strong>Status:</strong> {result.status}</p>
                      {result.response && (
                        <details className="mt-2">
                          <summary className="cursor-pointer text-blue-300 hover:text-blue-200">
                            View Response Details
                          </summary>
                          <pre className="mt-2 p-2 bg-gray-900/50 rounded text-xs overflow-x-auto">
                            {JSON.stringify(result.response, null, 2)}
                          </pre>
                        </details>
                      )}
                    </div>
                  ) : (
                    <div className="text-sm text-gray-300">
                      <p><strong>Error:</strong> {result.error}</p>
                      {result.errorType && (
                        <p><strong>Type:</strong> {result.errorType}</p>
                      )}
                      <div className="mt-2 p-2 bg-orange-900/30 rounded border border-orange-700/30">
                        <p className="text-orange-200 text-xs">
                          <strong>Solution:</strong> {getSolution(result)}
                        </p>
                      </div>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Help Section */}
        <div className="bg-blue-900/20 border-blue-700/30 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <Info className="w-5 h-5 text-blue-400 mt-0.5" />
            <div>
              <h4 className="font-semibold text-blue-300 mb-2">About These Tests</h4>
              <ul className="text-sm text-blue-200 space-y-1">
                <li>• <strong>Authentication Check:</strong> Verifies Basic Auth is working</li>
                <li>• <strong>Draft Creation:</strong> Tests creating draft posts</li>
                <li>• <strong>Published Post:</strong> Tests publishing live posts</li>
                <li>• <strong>Media Upload:</strong> Tests file upload capabilities</li>
              </ul>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default WordPressPostTester;
