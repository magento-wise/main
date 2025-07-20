-- PHASE 1: Create new tables and add missing columns
-- This phase focuses on creating new structures without breaking existing ones

-- Step 1: Add missing fields to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS subscription_tier TEXT DEFAULT 'free';

-- Step 2: Create dedicated videos table (single source of truth)
CREATE TABLE IF NOT EXISTS public.videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id TEXT NOT NULL UNIQUE,
  channel_id TEXT NOT NULL,
  channel_name TEXT NOT NULL,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  duration TEXT,
  description TEXT,
  transcript TEXT,
  thumbnail_url TEXT,
  view_count INTEGER DEFAULT 0,
  published_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 3: Create proper youtube_api_keys table structure
CREATE TABLE IF NOT EXISTS public.youtube_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  api_key TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  daily_quota_used INTEGER DEFAULT 0,
  daily_quota_limit INTEGER DEFAULT 10000,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 4: Create service_usage table to replace ai_service_usage
CREATE TABLE IF NOT EXISTS public.service_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  service_type TEXT NOT NULL, -- 'openai', 'dalle', 'youtube'
  content_type TEXT NOT NULL, -- 'article', 'banner', 'preview'
  tokens_used INTEGER DEFAULT 0,
  cost_usd DECIMAL(10,4) DEFAULT 0,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 5: Create user_wp_credentials table
CREATE TABLE IF NOT EXISTS public.user_wp_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  wp_url TEXT NOT NULL,
  wp_username TEXT NOT NULL,
  wp_password TEXT NOT NULL, -- Will be encrypted
  status TEXT DEFAULT 'connected',
  last_tested TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, wp_url)
);

-- Step 6: Add missing featured_image_url to articles
ALTER TABLE public.articles 
ADD COLUMN IF NOT EXISTS featured_image_url TEXT;

-- Step 7: Add video_id reference to articles
ALTER TABLE public.articles 
ADD COLUMN IF NOT EXISTS video_id TEXT;