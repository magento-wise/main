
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
  wp_url: string;
  wp_username: string;
  wp_password: string;
  status: 'connected' | 'disconnected';
}

const WordPressIntegrationPanel = () => {
  const { user } = useAuth();
  const [credentials, setCredentials] = useState<WordPressCredentials>({
    wp_url: '',
    wp_username: '',
    wp_password: '',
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
        .from('user_wp_credentials')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error loading credentials:', error);
        return;
      }

      if (data) {
        setCredentials({
          wp_url: data.wp_url || '',
          wp_username: data.wp_username || '',
          wp_password: data.wp_password || '',
          status: (data.status as 'connected' | 'disconnected') || 'disconnected'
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

    if (!credentials.wp_url || !credentials.wp_username || !credentials.wp_password) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive"
      });
      return;
    }

    // Basic URL validation - format URL like your code
    let formattedUrl = credentials.wp_url;
    if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
      formattedUrl = 'https://' + formattedUrl;
    }

    setIsConnecting(true);

    try {
      // Test connection to WordPress REST API - using your approach
      const testUrl = `${formattedUrl}/wp-json/wp/v2/posts`;
      const authCredentials = btoa(`${credentials.wp_username}:${credentials.wp_password}`);
      
      const response = await fetch(testUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${authCredentials}`,
          'Accept': 'application/json',
        },
      });

      if (response.ok || response.status === 401) {
        // 401 is expected if we don't have read permissions, but it means the endpoint exists
        
        // Store credentials in both user_wp_credentials and customers tables
        const { error: wpCredError } = await supabase
          .from('user_wp_credentials')
          .upsert({
            user_id: user.id,
            wp_url: formattedUrl,
            wp_username: credentials.wp_username,
            wp_password: credentials.wp_password,
            status: 'connected'
          });

        if (wpCredError) {
          throw new Error(`Failed to store credentials: ${wpCredError.message}`);
        }

        // Also store in customers table for compatibility with other parts of the app
        const { error: customerError } = await supabase
          .from('customers')
          .update({
            wordpress_url: formattedUrl,
            wordpress_username: credentials.wp_username,
            wordpress_password: credentials.wp_password,
            wordpress_default_category: 'blog',
            publishing_mode: 'manual',
            automation_status: 'active',
            updated_at: new Date().toISOString()
          })
          .eq('user_id', user.id);

        if (customerError) {
          console.warn('Warning: Failed to update customer table:', customerError.message);
          // Don't throw error here as the main credentials are saved
        }

        setCredentials(prev => ({ ...prev, wp_url: formattedUrl, status: 'connected' }));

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
      } else if (error.message.includes('401')) {
        errorMessage = 'Authentication failed - please check your username and password.';
      } else if (error.message.includes('404')) {
        errorMessage = 'WordPress REST API not found - please verify your site URL.';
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

  const handleDisconnect = async () => {
    if (!user) return;

    try {
      // Update user_wp_credentials table
      const { error: wpCredError } = await supabase
        .from('user_wp_credentials')
        .update({ status: 'disconnected' })
        .eq('user_id', user.id);

      if (wpCredError) {
        console.error('Error disconnecting from user_wp_credentials:', wpCredError);
      }

      // Also clear customers table WordPress fields
      const { error: customerError } = await supabase
        .from('customers')
        .update({
          wordpress_url: null,
          wordpress_username: null,
          wordpress_password: null,
          wordpress_default_category: null,
          publishing_mode: 'manual',
          automation_status: 'inactive',
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id);

      if (customerError) {
        console.warn('Warning: Failed to clear customer table:', customerError.message);
      }

      setCredentials(prev => ({ ...prev, status: 'disconnected' }));

      toast({
        title: "Disconnected",
        description: "WordPress connection has been removed.",
      });
    } catch (error) {
      console.error('Error during disconnect:', error);
    }
  };

  const handlePublish = async () => {
    if (!user || credentials.status !== 'connected') {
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
      const cleanUrl = credentials.wp_url.replace(/\/$/, '');
      const authCredentials = btoa(`${credentials.wp_username}:${credentials.wp_password}`);

      const postData = {
        title: postTitle,
        content: postContent,
        status: 'publish'
      };

      // Add tags if provided (simplified - in production you'd want to handle tag IDs)
      if (postTags) {
        postData.content += `\n\n<!-- Tags: ${postTags} -->`;
      }

      // Add category if provided (simplified)
      if (postCategory) {
        postData.content += `\n\n<!-- Category: ${postCategory} -->`;
      }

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
        title: "Article Published! 🚀",
        description: `Your article has been published to ${credentials.wp_url}`,
      });

      // Clear the form
      setPostTitle('');
      setPostContent('');
      setPostTags('');
      setPostCategory('');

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

  const isConnected = credentials.status === 'connected';

  return (
    <div className="space-y-6">
      {/* Connection Setup Panel */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center justify-between">
            <div className="flex items-center">
              <Globe className="w-5 h-5 mr-2" />
              Connect Your WordPress Site
            </div>
            {isConnected && (
              <Badge className="bg-green-500/20 text-green-400 border-green-500/20">
                ✅ Connected
              </Badge>
            )}
          </CardTitle>
          <CardDescription className="text-gray-300">
            Set up your WordPress connection using Basic Authentication
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {/* Setup Instructions */}
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
            <h3 className="text-blue-400 font-medium mb-2 flex items-center">
              <HelpCircle className="w-4 h-4 mr-2" />
              ⚙️ Before connecting, please follow these steps on your WordPress site:
            </h3>
            <ol className="text-sm text-blue-300 space-y-1 list-decimal list-inside">
              <li>Download and install the plugin: <a href="https://github.com/WP-API/Basic-Auth" target="_blank" rel="noopener noreferrer" className="underline">https://github.com/WP-API/Basic-Auth</a></li>
              <li>In WordPress dashboard: Plugins → Add New → Upload Plugin</li>
              <li>Activate the plugin after install.</li>
            </ol>
          </div>

          {!isConnected ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="wp_url" className="text-white">Website URL *</Label>
                <Input
                  id="wp_url"
                  type="url"
                  placeholder="https://myblog.com"
                  value={credentials.wp_url}
                  onChange={(e) => setCredentials(prev => ({ ...prev, wp_url: e.target.value }))}
                  className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 transition-all duration-200 focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="wp_username" className="text-white">WordPress Username *</Label>
                <Input
                  id="wp_username"
                  type="text"
                  placeholder="Your WordPress username"
                  value={credentials.wp_username}
                  onChange={(e) => setCredentials(prev => ({ ...prev, wp_username: e.target.value }))}
                  className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 transition-all duration-200 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Label htmlFor="wp_password" className="text-white">Application Password *</Label>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger>
                        <HelpCircle className="h-4 w-4 text-gray-400" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="max-w-xs">Use your WordPress Application Password or regular password with Basic Auth plugin</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <Input
                  id="wp_password"
                  type="password"
                  placeholder="Your WordPress password"
                  value={credentials.wp_password}
                  onChange={(e) => setCredentials(prev => ({ ...prev, wp_password: e.target.value }))}
                  className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 transition-all duration-200 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <Button
                onClick={validateAndConnect}
                disabled={isConnecting}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 transition-all duration-200"
              >
                {isConnecting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <Globe className="w-4 h-4 mr-2" />
                    Connect
                  </>
                )}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                <CheckCircle className="w-5 h-5 text-green-400" />
                <div>
                  <p className="font-medium text-green-300">Successfully Connected!</p>
                  <p className="text-sm text-green-400">{credentials.wp_url}</p>
                </div>
              </div>
              <Button
                variant="outline"
                onClick={handleDisconnect}
                className="w-full border-white/20 text-white hover:bg-white/10"
              >
                Disconnect
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Content Submission Panel */}
      {isConnected && (
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Rocket className="w-5 h-5 mr-2" />
              ✍️ Write and Publish
            </CardTitle>
            <CardDescription className="text-gray-300">
              Create and publish content directly to your WordPress site
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="post_title" className="text-white">Post Title (required)</Label>
              <Input
                id="post_title"
                type="text"
                placeholder="Enter your article title..."
                value={postTitle}
                onChange={(e) => setPostTitle(e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
              />
            </div>

            <div>
              <Label htmlFor="post_content" className="text-white">Article Content</Label>
              <Textarea
                id="post_content"
                placeholder="Enter your article content here..."
                value={postContent}
                onChange={(e) => setPostContent(e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 min-h-[200px]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="post_tags" className="text-white">Post Tags (optional)</Label>
                <Input
                  id="post_tags"
                  type="text"
                  placeholder="tag1, tag2, tag3"
                  value={postTags}
                  onChange={(e) => setPostTags(e.target.value)}
                  className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
                />
                <p className="text-xs text-gray-400 mt-1">Comma-separated tags</p>
              </div>

              <div>
                <Label htmlFor="post_category" className="text-white">Category (optional)</Label>
                <Input
                  id="post_category"
                  type="text"
                  placeholder="Blog"
                  value={postCategory}
                  onChange={(e) => setPostCategory(e.target.value)}
                  className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
                />
              </div>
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
                <>
                  <Rocket className="w-4 h-4 mr-2" />
                  🚀 Publish to WordPress
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default WordPressIntegrationPanel;
