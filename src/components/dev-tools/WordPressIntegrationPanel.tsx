
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/hooks/use-toast';
import { AlertCircle, CheckCircle, Loader2, Globe, Rocket, HelpCircle } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

interface WordPressCredentials {
  wordpress_url: string;
  wordpress_username: string;
  wordpress_password: string;
  status: 'connected' | 'disconnected';
}

const WordPressIntegrationPanel = () => {
  const { user } = useAuth();
  const [credentials, setCredentials] = useState<WordPressCredentials>({
    wordpress_url: '',
    wordpress_username: '',
    wordpress_password: '',
    status: 'disconnected'
  });
  
  const [isConnecting, setIsConnecting] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  
  // Content form state
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postTags, setPostTags] = useState('');
  const [postCategory, setPostCategory] = useState('');

  useEffect(() => {
    loadStoredCredentials();
  }, [user]);

  const loadStoredCredentials = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('customers')
        .select('wordpress_url, wordpress_username, wordpress_password')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error loading credentials:', error);
        return;
      }

      if (data) {
        setCredentials({
          wordpress_url: data.wordpress_url || '',
          wordpress_username: data.wordpress_username || '',
          wordpress_password: data.wordpress_password || '',
          status: data.wordpress_url ? 'connected' : 'disconnected'
        });
      }
    } catch (error) {
      console.error('Error loading stored credentials:', error);
    }
  };

  const validateAndConnect = async () => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to connect your WordPress site.",
        variant: "destructive"
      });
      return;
    }

    if (!credentials.wordpress_url || !credentials.wordpress_username || !credentials.wordpress_password) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive"
      });
      return;
    }

    // Basic URL validation - format URL like your code
    let formattedUrl = credentials.wordpress_url;
    if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
      formattedUrl = 'https://' + formattedUrl;
    }

    setIsConnecting(true);

    try {
      // Test connection using Basic Auth
      const authString = btoa(`${credentials.wordpress_username}:${credentials.wordpress_password}`);
      
      const response = await fetch(`${formattedUrl}/wp-json/wp/v2/users/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${authString}`,
          'Accept': 'application/json'
        }
      });

      if (response.ok) {
        // Save credentials to database
        const { error } = await supabase
          .from('customers')
          .update({
            wordpress_url: formattedUrl,
            wordpress_username: credentials.wordpress_username,
            wordpress_password: credentials.wordpress_password,
            updated_at: new Date().toISOString()
          })
          .eq('user_id', user.id);

        if (error) {
          throw new Error(`Database error: ${error.message}`);
        }

        setCredentials(prev => ({ ...prev, status: 'connected' }));
        
        toast({
          title: "Connection Successful! ✅",
          description: "WordPress site connected successfully."
        });
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error: any) {
      console.error('WordPress connection failed:', error);
      
      toast({
        title: "Connection Failed ❌",
        description: error.message || "Failed to connect to WordPress site.",
        variant: "destructive"
      });
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('customers')
        .update({
          wordpress_url: null,
          wordpress_username: null,
          wordpress_password: null,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id);

      if (error) {
        throw new Error(`Database error: ${error.message}`);
      }

      setCredentials({
        wordpress_url: '',
        wordpress_username: '',
        wordpress_password: '',
        status: 'disconnected'
      });

      toast({
        title: "Disconnected Successfully",
        description: "WordPress site has been disconnected."
      });
    } catch (error: any) {
      console.error('Error disconnecting:', error);
      toast({
        title: "Disconnect Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handlePublish = async () => {
    if (!user || credentials.status !== 'connected') {
      toast({
        title: "Not Connected",
        description: "Please connect your WordPress site first.",
        variant: "destructive"
      });
      return;
    }

    if (!postTitle || !postContent) {
      toast({
        title: "Missing Content",
        description: "Please fill in title and content.",
        variant: "destructive"
      });
      return;
    }

    setIsPublishing(true);

    try {
      const { data, error } = await supabase.functions.invoke('publish-to-wordpress', {
        body: {
          title: postTitle,
          content: postContent,
          tags: postTags,
          category: postCategory,
          user_id: user.id
        }
      });

      if (error) throw error;

      if (data.success) {
        toast({
          title: "Published Successfully! ✅",
          description: "Your post has been published to WordPress."
        });
        
        // Clear form
        setPostTitle('');
        setPostContent('');
        setPostTags('');
        setPostCategory('');
      } else {
        throw new Error(data.error || 'Unknown error');
      }
    } catch (error: any) {
      console.error('Publishing failed:', error);
      toast({
        title: "Publishing Failed ❌",
        description: error.message || "Failed to publish to WordPress.",
        variant: "destructive"
      });
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <Card className="bg-gray-800/50 backdrop-blur-md border-gray-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Globe className="w-5 h-5 mr-2" />
          WordPress Integration
        </CardTitle>
        <CardDescription className="text-gray-300">
          Connect and manage your WordPress site integration
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Connection Status */}
        <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg border border-gray-600">
          <div className="flex items-center space-x-3">
            {credentials.status === 'connected' ? (
              <CheckCircle className="w-5 h-5 text-green-400" />
            ) : (
              <AlertCircle className="w-5 h-5 text-orange-400" />
            )}
            <div>
              <h3 className="font-semibold text-white">Connection Status</h3>
              <p className="text-sm text-gray-300">
                {credentials.status === 'connected' ? 'Connected to WordPress' : 'Not connected'}
              </p>
            </div>
          </div>
          <Badge variant={credentials.status === 'connected' ? 'default' : 'secondary'}>
            {credentials.status === 'connected' ? 'Connected' : 'Disconnected'}
          </Badge>
        </div>

        {/* Credentials Form */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-white">WordPress Credentials</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="wpUrl" className="text-white">WordPress URL</Label>
              <Input
                id="wpUrl"
                type="url"
                placeholder="https://your-site.com"
                value={credentials.wordpress_url}
                onChange={(e) => setCredentials({...credentials, wordpress_url: e.target.value})}
                className="bg-gray-700/50 border-gray-600 text-white placeholder:text-gray-400 focus:border-blue-500"
              />
            </div>
            
            <div>
              <Label htmlFor="wpUsername" className="text-white">Username</Label>
              <Input
                id="wpUsername"
                type="text"
                placeholder="admin"
                value={credentials.wordpress_username}
                onChange={(e) => setCredentials({...credentials, wordpress_username: e.target.value})}
                className="bg-gray-700/50 border-gray-600 text-white placeholder:text-gray-400 focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="wpPassword" className="text-white">Password</Label>
            <Input
              id="wpPassword"
              type="password"
              placeholder="Your WordPress password"
              value={credentials.wordpress_password}
              onChange={(e) => setCredentials({...credentials, wordpress_password: e.target.value})}
              className="bg-gray-700/50 border-gray-600 text-white placeholder:text-gray-400 focus:border-blue-500"
            />
          </div>

          <div className="flex space-x-3">
            <Button
              onClick={validateAndConnect}
              disabled={isConnecting}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isConnecting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Connecting...
                </>
              ) : (
                <>
                  <Rocket className="w-4 h-4 mr-2" />
                  Connect
                </>
              )}
            </Button>
            
            {credentials.status === 'connected' && (
              <Button
                onClick={handleDisconnect}
                variant="outline"
                className="border-gray-600 text-gray-300 hover:bg-gray-700"
              >
                Disconnect
              </Button>
            )}
          </div>
        </div>

        <Separator className="bg-gray-600" />

        {/* Content Publishing */}
        {credentials.status === 'connected' && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-white">Test Content Publishing</h3>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="postTitle" className="text-white">Post Title</Label>
                <Input
                  id="postTitle"
                  type="text"
                  placeholder="Test Post Title"
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  className="bg-gray-700/50 border-gray-600 text-white placeholder:text-gray-400 focus:border-blue-500"
                />
              </div>

              <div>
                <Label htmlFor="postContent" className="text-white">Post Content</Label>
                <Textarea
                  id="postContent"
                  placeholder="Enter your post content here..."
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  className="bg-gray-700/50 border-gray-600 text-white placeholder:text-gray-400 focus:border-blue-500 min-h-[100px]"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="postTags" className="text-white">Tags (comma separated)</Label>
                  <Input
                    id="postTags"
                    type="text"
                    placeholder="tag1, tag2, tag3"
                    value={postTags}
                    onChange={(e) => setPostTags(e.target.value)}
                    className="bg-gray-700/50 border-gray-600 text-white placeholder:text-gray-400 focus:border-blue-500"
                  />
                </div>
                
                <div>
                  <Label htmlFor="postCategory" className="text-white">Category</Label>
                  <Input
                    id="postCategory"
                    type="text"
                    placeholder="Uncategorized"
                    value={postCategory}
                    onChange={(e) => setPostCategory(e.target.value)}
                    className="bg-gray-700/50 border-gray-600 text-white placeholder:text-gray-400 focus:border-blue-500"
                  />
                </div>
              </div>

              <Button
                onClick={handlePublish}
                disabled={isPublishing || !postTitle || !postContent}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                {isPublishing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Publishing...
                  </>
                ) : (
                  <>
                    <Rocket className="w-4 h-4 mr-2" />
                    Publish Test Post
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {/* Help Section */}
        <div className="bg-blue-900/20 border-blue-700/30 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <HelpCircle className="w-5 h-5 text-blue-400 mt-0.5" />
            <div>
              <h4 className="font-semibold text-blue-300 mb-2">Need Help?</h4>
              <ul className="text-sm text-blue-200 space-y-1">
                <li>• Make sure your WordPress site has Basic Auth plugin installed</li>
                <li>• Verify your WordPress credentials are correct</li>
                <li>• Check that your WordPress site is accessible</li>
                <li>• Ensure your user has publishing permissions</li>
              </ul>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default WordPressIntegrationPanel;
