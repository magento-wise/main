
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/AppSidebar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Globe, Save, Send, CheckCircle, Eye, EyeOff } from 'lucide-react';

interface WordPressConnection {
  id: string;
  wp_url: string;
  wp_username: string;
  status: 'connected' | 'disconnected';
}

const WP = () => {
  const { user } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [connection, setConnection] = useState<WordPressConnection | null>(null);
  const [loading, setLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);

  // Connection form state
  const [wpUrl, setWpUrl] = useState('');
  const [wpUsername, setWpUsername] = useState('');
  const [wpPassword, setWpPassword] = useState('');

  // Content form state
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postTags, setPostTags] = useState('');
  const [postCategory, setPostCategory] = useState('');

  useEffect(() => {
    loadConnection();
  }, [user]);

  const loadConnection = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('customers')
        .select('id, wordpress_url, wordpress_username')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error loading connection:', error);
        return;
      }

      if (data && data.wordpress_url && data.wordpress_username) {
        setConnection({
          id: data.id,
          wp_url: data.wordpress_url,
          wp_username: data.wordpress_username,
          status: 'connected'
        });
      }
    } catch (error) {
      console.error('Error loading connection:', error);
    }
  };

  const testConnection = async (url: string, username: string, password: string) => {
    try {
      const credentials = btoa(`${username}:${password}`);
      const testUrl = `${url.replace(/\/$/, '')}/wp-json/wp/v2/posts?per_page=1`;
      
      const response = await fetch(testUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Content-Type': 'application/json'
        }
      });

      return response.ok;
    } catch (error) {
      console.error('Connection test failed:', error);
      return false;
    }
  };

  const handleConnect = async () => {
    if (!user || !wpUrl || !wpUsername || !wpPassword) {
      toast({
        title: "Missing Information",
        description: "Please fill in all WordPress connection details.",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      // Test connection first
      const isValid = await testConnection(wpUrl, wpUsername, wpPassword);
      
      if (!isValid) {
        toast({
          title: "Connection Failed",
          description: "Authentication failed, please check plugin setup or credentials.",
          variant: "destructive"
        });
        return;
      }

      // Save credentials
      const { data, error } = await supabase
        .from('customers')
        .upsert({
          user_id: user.id,
          email: user.email || '',
          full_name: user.user_metadata?.full_name || user.email || '',
          wordpress_url: wpUrl,
          wordpress_username: wpUsername,
          wordpress_password: wpPassword,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'user_id'
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      setConnection({
        id: data.id,
        wp_url: wpUrl,
        wp_username: wpUsername,
        status: 'connected'
      });

      // Clear form
      setWpUrl('');
      setWpUsername('');
      setWpPassword('');

      toast({
        title: "Success!",
        description: `Connected to ${new URL(wpUrl).hostname}`,
      });

    } catch (error: any) {
      console.error('Error connecting:', error);
      toast({
        title: "Connection Error",
        description: error.message || "Unable to connect to WordPress site.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async () => {
    if (!connection || !postTitle || !postContent) {
      toast({
        title: "Missing Information",
        description: "Please fill in post title and content.",
        variant: "destructive"
      });
      return;
    }

    setPublishing(true);

    try {
      // Get credentials from database
      const { data: customer, error: fetchError } = await supabase
        .from('customers')
        .select('wordpress_url, wordpress_username, wordpress_password')
        .eq('id', connection.id)
        .single();

      if (fetchError || !customer) {
        throw new Error('Unable to retrieve WordPress credentials');
      }

      // Prepare post data
      const postData = {
        title: postTitle,
        content: postContent,
        status: 'publish',
        ...(postTags && { tags: postTags.split(',').map(tag => tag.trim()) }),
        ...(postCategory && { categories: [postCategory] })
      };

      // Publish to WordPress
      const credentials = btoa(`${customer.wordpress_username}:${customer.wordpress_password}`);
      const publishUrl = `${customer.wordpress_url.replace(/\/$/, '')}/wp-json/wp/v2/posts`;

      const response = await fetch(publishUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(postData)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Publishing failed: ${response.status} ${errorText}`);
      }

      const result = await response.json();

      // Clear form
      setPostTitle('');
      setPostContent('');
      setPostTags('');
      setPostCategory('');

      toast({
        title: "Success!",
        description: `Your article has been published to ${new URL(customer.wordpress_url).hostname}`,
      });

    } catch (error: any) {
      console.error('Error publishing:', error);
      
      let errorMessage = 'Unable to publish to WordPress site.';
      if (error.message.includes('401')) {
        errorMessage = 'Authentication failed, please check plugin setup or credentials.';
      } else if (error.message.includes('Network')) {
        errorMessage = 'Unable to reach WordPress site, please try again.';
      }

      toast({
        title: "Publishing Error",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setPublishing(false);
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
                <h1 className="text-2xl font-bold text-white">WordPress Publisher</h1>
                <p className="text-sm text-gray-300">Connect and publish to your WordPress site</p>
              </div>
            </div>
          </header>

          <main className="flex-1 p-6 space-y-6">
            {/* Connection Panel */}
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center justify-between">
                  <div className="flex items-center">
                    <Globe className="w-5 h-5 mr-2" />
                    Connect Your WordPress Site
                  </div>
                  {connection && (
                    <div className="flex items-center text-green-400 text-sm">
                      <CheckCircle className="w-4 h-4 mr-1" />
                      Connected to {new URL(connection.wp_url).hostname}
                    </div>
                  )}
                </CardTitle>
                <CardDescription className="text-gray-300">
                  Set up your WordPress connection using Basic Authentication
                </CardDescription>
              </CardHeader>
              
              <CardContent className="space-y-4">
                {/* Setup Instructions */}
                <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                  <h4 className="text-blue-300 font-medium mb-2">⚙️ Before connecting, please follow these steps on your WordPress site:</h4>
                  <ol className="text-sm text-blue-200 space-y-1 list-decimal list-inside">
                    <li>Download and install the plugin: <a href="https://github.com/WP-API/Basic-Auth" target="_blank" rel="noopener noreferrer" className="underline">Basic Auth Plugin</a></li>
                    <li>In WordPress dashboard: Plugins → Add New → Upload Plugin</li>
                    <li>Activate the plugin after install.</li>
                  </ol>
                </div>

                {!connection && (
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <Label htmlFor="wp_url" className="text-white">Website URL</Label>
                      <Input
                        id="wp_url"
                        type="url"
                        placeholder="https://myblog.com"
                        value={wpUrl}
                        onChange={(e) => setWpUrl(e.target.value)}
                        className="bg-white/5 border-white/10 text-white placeholder:text-gray-400"
                      />
                    </div>

                    <div>
                      <Label htmlFor="wp_username" className="text-white">WordPress Username</Label>
                      <Input
                        id="wp_username"
                        type="text"
                        placeholder="admin"
                        value={wpUsername}
                        onChange={(e) => setWpUsername(e.target.value)}
                        className="bg-white/5 border-white/10 text-white placeholder:text-gray-400"
                      />
                    </div>

                    <div>
                      <Label htmlFor="wp_password" className="text-white">Application Password or WP Password</Label>
                      <div className="relative">
                        <Input
                          id="wp_password"
                          type={showPassword ? "text" : "password"}
                          placeholder="Your WordPress password"
                          value={wpPassword}
                          onChange={(e) => setWpPassword(e.target.value)}
                          className="bg-white/5 border-white/10 text-white placeholder:text-gray-400 pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <p className="text-xs text-gray-400 mt-1">
                        Use Basic Auth plugin credentials
                      </p>
                    </div>

                    <Button
                      onClick={handleConnect}
                      disabled={loading}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      {loading ? 'Connecting...' : 'Connect'}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Content Submission Panel */}
            {connection && (
              <Card className="bg-white/5 backdrop-blur-md border-white/10">
                <CardHeader>
                  <CardTitle className="text-white flex items-center">
                    <Send className="w-5 h-5 mr-2" />
                    Write and Publish
                  </CardTitle>
                  <CardDescription className="text-gray-300">
                    Create and publish content directly to your WordPress site
                  </CardDescription>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="post_title" className="text-white">Post Title *</Label>
                    <Input
                      id="post_title"
                      type="text"
                      placeholder="Enter your article title"
                      value={postTitle}
                      onChange={(e) => setPostTitle(e.target.value)}
                      className="bg-white/5 border-white/10 text-white placeholder:text-gray-400"
                    />
                  </div>

                  <div>
                    <Label htmlFor="post_content" className="text-white">Article Content *</Label>
                    <Textarea
                      id="post_content"
                      placeholder="Enter your article content here..."
                      value={postContent}
                      onChange={(e) => setPostContent(e.target.value)}
                      className="bg-white/5 border-white/10 text-white placeholder:text-gray-400 min-h-[200px]"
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
                        className="bg-white/5 border-white/10 text-white placeholder:text-gray-400"
                      />
                      <p className="text-xs text-gray-400 mt-1">Comma-separated</p>
                    </div>

                    <div>
                      <Label htmlFor="post_category" className="text-white">Category (optional)</Label>
                      <Input
                        id="post_category"
                        type="text"
                        placeholder="blog"
                        value={postCategory}
                        onChange={(e) => setPostCategory(e.target.value)}
                        className="bg-white/5 border-white/10 text-white placeholder:text-gray-400"
                      />
                    </div>
                  </div>

                  <Button
                    onClick={handlePublish}
                    disabled={publishing || !postTitle || !postContent}
                    className="w-full bg-green-600 hover:bg-green-700"
                  >
                    {publishing ? 'Publishing...' : '🚀 Publish to WordPress'}
                  </Button>
                </CardContent>
              </Card>
            )}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default WP;
