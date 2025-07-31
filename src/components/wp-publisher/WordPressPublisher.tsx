
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from '@/hooks/use-toast';
import { Globe, Loader2, CheckCircle, AlertTriangle, Edit, Rocket } from 'lucide-react';

interface WordPressCredentials {
  url: string;
  username: string;
  password: string;
}

const WordPressPublisher = () => {
  const [credentials, setCredentials] = useState<WordPressCredentials>({
    url: '',
    username: '',
    password: ''
  });
  
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  
  // Content form state
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');

  const handleConnect = async () => {
    if (!credentials.url || !credentials.username || !credentials.password) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive"
      });
      return;
    }

    // Format URL
    let formattedUrl = credentials.url;
    if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
      formattedUrl = 'https://' + formattedUrl;
    }

    setIsConnecting(true);

    try {
      // Test connection to WordPress REST API
      const testUrl = `${formattedUrl}/wp-json/wp/v2/posts`;
      const authCredentials = btoa(`${credentials.username}:${credentials.password}`);
      
      const response = await fetch(testUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${authCredentials}`,
          'Accept': 'application/json',
        },
      });

      if (response.ok || response.status === 401) {
        // Store credentials in localStorage for this session
        const credentialsData = {
          ...credentials,
          url: formattedUrl,
          timestamp: Date.now()
        };
        
        localStorage.setItem('wp_publisher_credentials', JSON.stringify(credentialsData));
        
        setCredentials(prev => ({ ...prev, url: formattedUrl }));
        setIsConnected(true);

        toast({
          title: "Connection Successful! ✅",
          description: `Successfully connected to ${formattedUrl}`,
        });
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

    } catch (error: any) {
      console.error('Connection failed:', error);
      
      let errorMessage = "Authentication failed. Please check your plugin setup and credentials.";
      if (error.message.includes('Failed to fetch') || error.message.includes('CORS')) {
        errorMessage = 'CORS error - WordPress site is blocking external requests. Please check your Basic Auth plugin setup.';
      }

      toast({
        title: "Connection Failed ❌",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = () => {
    setIsConnected(false);
    localStorage.removeItem('wp_publisher_credentials');
    
    toast({
      title: "Disconnected",
      description: "WordPress connection has been removed.",
    });
  };

  const handlePublish = async () => {
    if (!isConnected) {
      toast({
        title: "Not Connected",
        description: "Please connect to WordPress first.",
        variant: "destructive"
      });
      return;
    }

    if (!postTitle || !postContent) {
      toast({
        title: "Missing Content",
        description: "Please provide both title and content.",
        variant: "destructive"
      });
      return;
    }

    setIsPublishing(true);

    try {
      const cleanUrl = credentials.url.replace(/\/$/, '');
      const authCredentials = btoa(`${credentials.username}:${credentials.password}`);

      const postData = {
        title: postTitle,
        content: postContent,
        status: 'publish'
      };

      const response = await fetch(`${cleanUrl}/wp-json/wp/v2/posts`, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${authCredentials}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(postData)
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`Publishing failed: ${response.status} - ${errorData}`);
      }

      const result = await response.json();

      toast({
        title: "Article Published!",
        description: `Your article has been published to ${credentials.url}`,
      });

      // Clear the form
      setPostTitle('');
      setPostContent('');

    } catch (error: any) {
      console.error('Publishing failed:', error);
      
      toast({
        title: "Publishing Failed ❌",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsPublishing(false);
    }
  };

  // Load saved credentials on component mount
  React.useEffect(() => {
    const savedCredentials = localStorage.getItem('wp_publisher_credentials');
    if (savedCredentials) {
      try {
        const parsed = JSON.parse(savedCredentials);
        setCredentials(parsed);
        setIsConnected(true);
      } catch (error) {
        console.error('Error loading saved credentials:', error);
      }
    }
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <div className="w-16 h-16 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center">
              <Globe className="w-8 h-8 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">WordPress Publisher</h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Connect your WordPress site once and publish content instantly with a single click. 
            No repeated logins required.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Connect WordPress Site */}
          <Card className="bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <Globe className="w-5 h-5 text-blue-600" />
                Connect Your WordPress Site
              </CardTitle>
            </CardHeader>
            
            <CardContent className="space-y-6">
              {!isConnected ? (
                <>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="website_url">Website URL *</Label>
                      <Input
                        id="website_url"
                        type="url"
                        placeholder="https://myblog.com"
                        value={credentials.url}
                        onChange={(e) => setCredentials(prev => ({ ...prev, url: e.target.value }))}
                        className="mt-1"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="wordpress_username">WordPress Username *</Label>
                      <Input
                        id="wordpress_username"
                        type="text"
                        placeholder="Your WordPress username"
                        value={credentials.username}
                        onChange={(e) => setCredentials(prev => ({ ...prev, username: e.target.value }))}
                        className="mt-1"
                      />
                    </div>

                    <div>
                      <Label htmlFor="wordpress_password">Application Password *</Label>
                      <Input
                        id="wordpress_password"
                        type="password"
                        placeholder="Your WordPress password"
                        value={credentials.password}
                        onChange={(e) => setCredentials(prev => ({ ...prev, password: e.target.value }))}
                        className="mt-1"
                      />
                    </div>
                  </div>

                  <Button
                    onClick={handleConnect}
                    disabled={isConnecting}
                    className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                  >
                    {isConnecting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Connecting...
                      </>
                    ) : (
                      'Connect'
                    )}
                  </Button>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-lg">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <div>
                      <p className="font-medium text-green-800">Successfully Connected!</p>
                      <p className="text-sm text-green-600">{credentials.url}</p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    onClick={handleDisconnect}
                    className="w-full"
                  >
                    Disconnect
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Write and Publish */}
          <Card className="bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <Edit className="w-5 h-5 text-purple-600" />
                Write and Publish
              </CardTitle>
            </CardHeader>
            
            <CardContent className="space-y-6">
              {!isConnected ? (
                <div className="text-center py-12">
                  <AlertTriangle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">Connect your WordPress site to start publishing</p>
                </div>
              ) : (
                <>
                  <div>
                    <Label htmlFor="post_title">Post Title (required)</Label>
                    <Input
                      id="post_title"
                      type="text"
                      placeholder="Enter your article title..."
                      value={postTitle}
                      onChange={(e) => setPostTitle(e.target.value)}
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="post_content">Article Content</Label>
                    <Textarea
                      id="post_content"
                      placeholder="Enter your article content here..."
                      value={postContent}
                      onChange={(e) => setPostContent(e.target.value)}
                      className="mt-1 min-h-[200px]"
                    />
                  </div>

                  <Button
                    onClick={handlePublish}
                    disabled={isPublishing || !postTitle || !postContent}
                    className="w-full bg-green-600 hover:bg-green-700"
                  >
                    {isPublishing ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Publishing...
                      </>
                    ) : (
                      'Publish to WordPress'
                    )}
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Setup Instructions */}
        <Alert className="mt-8 bg-orange-50 border-orange-200">
          <AlertTriangle className="h-4 w-4 text-orange-600" />
          <AlertDescription className="text-orange-800">
            <strong>⚙️ Before connecting, please follow these steps on your WordPress site:</strong>
            <ol className="mt-2 space-y-1 list-decimal list-inside">
              <li>Download and install the Basic Auth plugin: <a href="https://github.com/WP-API/Basic-Auth" target="_blank" rel="noopener noreferrer" className="underline text-blue-600">https://github.com/WP-API/Basic-Auth</a></li>
              <li>In WordPress dashboard: Plugins → Add New → Upload Plugin</li>
              <li>Activate the plugin after install.</li>
            </ol>
          </AlertDescription>
        </Alert>
      </div>
    </div>
  );
};

export default WordPressPublisher;
