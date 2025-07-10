-- Comprehensive table consolidation migration
-- This migration consolidates overlapping functionality across multiple tables

-- 1. CONTENT WORKFLOW CONSOLIDATION
-- Add missing columns to articles table to replace content_queue and published_posts functionality
ALTER TABLE articles ADD COLUMN IF NOT EXISTS transcript text;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS video_url text;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS video_duration text;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS video_views integer DEFAULT 0;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS priority integer DEFAULT 3;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS processing_started_at timestamp with time zone;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS processed_at timestamp with time zone;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS retry_count integer DEFAULT 0;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS last_error text;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS error_details jsonb DEFAULT '{}';
ALTER TABLE articles ADD COLUMN IF NOT EXISTS business_priority_score integer DEFAULT 50;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS estimated_processing_time integer DEFAULT 10;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS queue_position integer DEFAULT 0;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS performance_data jsonb DEFAULT '{}';
ALTER TABLE articles ADD COLUMN IF NOT EXISTS word_count integer;

-- Migrate data from content_queue to articles
INSERT INTO articles (
  customer_id, title, transcript, video_id, video_url, video_duration, 
  video_views, channel_name, priority, processing_started_at, processed_at,
  retry_count, last_error, error_details, business_priority_score,
  estimated_processing_time, queue_position, status, created_at
)
SELECT 
  client_id as customer_id,
  COALESCE(video_title, topic, 'Untitled') as title,
  transcript,
  video_id,
  video_url,
  video_duration::text,
  video_views,
  channel as channel_name,
  priority,
  processing_started_at,
  processed_at,
  retry_count,
  last_error,
  error_details,
  business_priority_score,
  estimated_processing_time,
  queue_position,
  CASE 
    WHEN status = 'pending' THEN 'pending'
    WHEN status = 'processing' THEN 'pending'
    WHEN status = 'completed' THEN 'published'
    ELSE 'draft'
  END as status,
  created_at
FROM content_queue
WHERE client_id IS NOT NULL
ON CONFLICT (id) DO NOTHING;

-- Migrate data from published_posts to articles
UPDATE articles 
SET 
  wordpress_post_id = pp.wordpress_post_id,
  performance_data = pp.performance_data,
  word_count = pp.word_count,
  featured_image_url = pp.featured_image_url,
  published_at = pp.published_at
FROM published_posts pp
WHERE articles.video_id IS NOT NULL 
  AND pp.title = articles.title;

-- 2. USER INFORMATION CONSOLIDATION
-- Add customer fields to profiles table
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS company text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS wordpress_url text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS wordpress_username text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS wordpress_password text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS wordpress_default_category text DEFAULT 'blog';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS publishing_mode text DEFAULT 'manual';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS publishing_interval_days integer DEFAULT 3;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS publishing_time time without time zone DEFAULT '10:00:00';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS next_publish_date timestamp with time zone;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS youtube_api_key text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS audience_challenges text[];
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS audience_aspirations text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS brand_settings jsonb DEFAULT '{}';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS strategy_settings jsonb;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS website_analysis_data jsonb DEFAULT '{}';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS plan text DEFAULT 'free';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS auto_enhance boolean DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS welcome_popup_seen boolean DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS activepieces_workflow_id text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS airtable_table_id text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS automation_status text DEFAULT 'active';

-- Migrate customer data to profiles
UPDATE profiles 
SET 
  company = c.company,
  email = c.email,
  full_name = COALESCE(profiles.full_name, c.full_name),
  wordpress_url = c.wordpress_url,
  wordpress_username = c.wordpress_username,
  wordpress_password = c.wordpress_password,
  wordpress_default_category = c.wordpress_default_category,
  publishing_mode = c.publishing_mode,
  publishing_interval_days = c.publishing_interval_days,
  publishing_time = c.publishing_time,
  next_publish_date = c.next_publish_date,
  youtube_api_key = c.youtube_api_key,
  audience_challenges = c.audience_challenges,
  audience_aspirations = c.audience_aspirations,
  brand_settings = c.brand_settings,
  strategy_settings = c.strategy_settings,
  website_analysis_data = c.website_analysis_data,
  plan = c.plan::text,
  auto_enhance = c.auto_enhance,
  welcome_popup_seen = c.welcome_popup_seen,
  activepieces_workflow_id = c.activepieces_workflow_id,
  airtable_table_id = c.airtable_table_id,
  automation_status = c.automation_status
FROM customers c
WHERE profiles.id = c.user_id;

-- 3. ANALYTICS CONSOLIDATION
-- Create unified analytics table
CREATE TABLE IF NOT EXISTS unified_analytics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  customer_id uuid,
  event_type text NOT NULL, -- 'ai_service_usage', 'banner_generation', 'monthly_summary', etc.
  event_date date NOT NULL DEFAULT CURRENT_DATE,
  event_hour integer,
  service_name text,
  content_type text,
  content_id uuid,
  tokens_consumed integer,
  cost_usd numeric,
  processing_time_seconds integer,
  success boolean DEFAULT true,
  error_message text,
  metadata jsonb DEFAULT '{}',
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on unified_analytics
ALTER TABLE unified_analytics ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for unified_analytics
CREATE POLICY "Users can view their own analytics" ON unified_analytics
FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can insert analytics" ON unified_analytics
FOR INSERT WITH CHECK (true);

CREATE POLICY "Admin can view all analytics" ON unified_analytics
FOR ALL USING (
  EXISTS (SELECT 1 FROM owner_config WHERE owner_user_id = auth.uid())
);

-- Migrate data from existing analytics tables
INSERT INTO unified_analytics (
  user_id, customer_id, event_type, service_name, content_type, content_id,
  tokens_consumed, cost_usd, metadata, created_at
)
SELECT 
  user_id, customer_id, 'ai_service_usage' as event_type,
  service_name, content_type, content_id, tokens_consumed, cost_usd,
  metadata, created_at
FROM ai_service_usage;

INSERT INTO unified_analytics (
  user_id, customer_id, event_type, content_id, cost_usd, 
  processing_time_seconds, success, error_message, metadata, created_at
)
SELECT 
  user_id, customer_id, 'banner_generation' as event_type,
  banner_id as content_id, cost_usd, processing_time_seconds,
  success, error_message, settings_used as metadata, created_at
FROM banner_analytics;

INSERT INTO unified_analytics (
  user_id, event_type, event_date, event_hour, cost_usd, 
  metadata, created_at
)
SELECT 
  user_id, 'generation_stats' as event_type, generation_date,
  generation_hour, cost_incurred_usd, 
  jsonb_build_object('previews_generated', previews_generated) as metadata,
  created_at
FROM user_generation_stats;

-- 4. SYSTEM CONFIGURATION CONSOLIDATION
-- Create unified system table
CREATE TABLE IF NOT EXISTS system_management (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL, -- 'config', 'control', 'alert', 'log'
  setting_key text NOT NULL,
  setting_value jsonb NOT NULL,
  description text,
  priority text DEFAULT 'medium',
  status text DEFAULT 'active',
  metadata jsonb DEFAULT '{}',
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  UNIQUE(category, setting_key)
);

-- Enable RLS on system_management
ALTER TABLE system_management ENABLE ROW LEVEL SECURITY;

-- Create RLS policy for system_management
CREATE POLICY "Admin can manage system settings" ON system_management
FOR ALL USING (
  EXISTS (SELECT 1 FROM owner_config WHERE owner_user_id = auth.uid())
);

-- Migrate system configuration data
INSERT INTO system_management (category, setting_key, setting_value, description, created_at, updated_at)
SELECT 
  'config' as category,
  'monitoring_config' as setting_key,
  jsonb_build_object(
    'enable_auto_monitoring', enable_auto_monitoring,
    'monitoring_interval_hours', monitoring_interval_hours,
    'max_concurrent_processing', max_concurrent_processing,
    'base_batch_delay_ms', base_batch_delay_ms,
    'base_video_delay_ms', base_video_delay_ms,
    'progressive_batch_delay_ms', progressive_batch_delay_ms,
    'extra_delay_per_5_videos_ms', extra_delay_per_5_videos_ms,
    'load_based_delay_cap_ms', load_based_delay_cap_ms,
    'enable_manual_delay_override', enable_manual_delay_override,
    'default_content_priority', default_content_priority,
    'last_global_check', last_global_check
  ) as setting_value,
  'System monitoring and processing configuration' as description,
  created_at, updated_at
FROM system_config
LIMIT 1;

INSERT INTO system_management (category, setting_key, setting_value, description, updated_at)
SELECT 
  'control' as category,
  setting_key,
  CASE 
    WHEN setting_value::text ~ '^[0-9]+(\.[0-9]+)?$' THEN to_jsonb(setting_value::numeric)
    WHEN setting_value::text IN ('true', 'false') THEN to_jsonb(setting_value::boolean)
    ELSE setting_value
  END as setting_value,
  description,
  updated_at
FROM system_controls;

INSERT INTO system_management (category, setting_key, setting_value, description, status, metadata, created_at)
SELECT 
  'alert' as category,
  alert_type as setting_key,
  jsonb_build_object('message', message, 'title', title) as setting_value,
  'System alert' as description,
  CASE WHEN resolved THEN 'resolved' ELSE 'active' END as status,
  jsonb_build_object('severity', severity, 'resolved_at', resolved_at) as metadata,
  created_at
FROM system_alerts;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_articles_customer_status ON articles(customer_id, status);
CREATE INDEX IF NOT EXISTS idx_articles_workflow_stage ON articles(workflow_stage);
CREATE INDEX IF NOT EXISTS idx_unified_analytics_user_type ON unified_analytics(user_id, event_type);
CREATE INDEX IF NOT EXISTS idx_unified_analytics_date ON unified_analytics(event_date);
CREATE INDEX IF NOT EXISTS idx_system_management_category ON system_management(category, status);

-- Update triggers for new consolidated tables
CREATE OR REPLACE FUNCTION update_unified_analytics_updated_at()
RETURNS trigger AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_unified_analytics_updated_at
    BEFORE UPDATE ON unified_analytics
    FOR EACH ROW
    EXECUTE FUNCTION update_unified_analytics_updated_at();

CREATE OR REPLACE FUNCTION update_system_management_updated_at()
RETURNS trigger AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_system_management_updated_at
    BEFORE UPDATE ON system_management
    FOR EACH ROW
    EXECUTE FUNCTION update_system_management_updated_at();