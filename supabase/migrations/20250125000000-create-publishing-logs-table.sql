-- Create publishing_logs table for tracking publishing activities
CREATE TABLE IF NOT EXISTS publishing_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  article_id UUID REFERENCES articles(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('publish_success', 'publish_failed', 'publish_auth_error', 'rate_limit_exceeded')),
  wordpress_post_id INTEGER,
  details TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_publishing_logs_user_id ON publishing_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_publishing_logs_article_id ON publishing_logs(article_id);
CREATE INDEX IF NOT EXISTS idx_publishing_logs_action ON publishing_logs(action);
CREATE INDEX IF NOT EXISTS idx_publishing_logs_created_at ON publishing_logs(created_at);

-- Create RLS policies
ALTER TABLE publishing_logs ENABLE ROW LEVEL SECURITY;

-- Users can only see their own publishing logs
CREATE POLICY "Users can view their own publishing logs" ON publishing_logs
  FOR SELECT USING (auth.uid() = user_id);

-- Users can insert their own publishing logs
CREATE POLICY "Users can insert their own publishing logs" ON publishing_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create wordpress_integrations table if it doesn't exist
CREATE TABLE IF NOT EXISTS wordpress_integrations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  wp_url TEXT NOT NULL,
  wp_username TEXT NOT NULL,
  wp_password TEXT NOT NULL,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'auth_error', 'inactive')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for wordpress_integrations
CREATE INDEX IF NOT EXISTS idx_wordpress_integrations_user_id ON wordpress_integrations(user_id);
CREATE INDEX IF NOT EXISTS idx_wordpress_integrations_status ON wordpress_integrations(status);

-- Create RLS policies for wordpress_integrations
ALTER TABLE wordpress_integrations ENABLE ROW LEVEL SECURITY;

-- Users can only see their own WordPress integrations
CREATE POLICY "Users can view their own WordPress integrations" ON wordpress_integrations
  FOR SELECT USING (auth.uid() = user_id);

-- Users can insert their own WordPress integrations
CREATE POLICY "Users can insert their own WordPress integrations" ON wordpress_integrations
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own WordPress integrations
CREATE POLICY "Users can update their own WordPress integrations" ON wordpress_integrations
  FOR UPDATE USING (auth.uid() = user_id);

-- Users can delete their own WordPress integrations
CREATE POLICY "Users can delete their own WordPress integrations" ON wordpress_integrations
  FOR DELETE USING (auth.uid() = user_id); 