-- Create daily banner previews tracking table
CREATE TABLE public.daily_banner_previews (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  customer_id UUID NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  previews_used INTEGER NOT NULL DEFAULT 0,
  last_preview_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  UNIQUE(user_id, date)
);

-- Create banner generation analytics table
CREATE TABLE public.banner_analytics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  customer_id UUID NOT NULL,
  banner_id UUID,
  article_title TEXT,
  generation_type TEXT NOT NULL DEFAULT 'production', -- 'preview' or 'production'
  quality_score DECIMAL(2,1), -- 1.0 to 5.0 stars
  user_rating DECIMAL(2,1), -- User's rating
  cost_usd DECIMAL(8,4),
  processing_time_seconds INTEGER,
  ai_service_used TEXT,
  settings_used JSONB DEFAULT '{}',
  success BOOLEAN NOT NULL DEFAULT true,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create banner test results table for preview system
CREATE TABLE public.banner_test_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  customer_id UUID NOT NULL,
  test_title TEXT NOT NULL,
  banner_url TEXT,
  banner_prompt TEXT,
  settings_snapshot JSONB NOT NULL DEFAULT '{}',
  user_feedback TEXT,
  approved BOOLEAN,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.daily_banner_previews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banner_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banner_test_results ENABLE ROW LEVEL SECURITY;

-- RLS Policies for daily_banner_previews
CREATE POLICY "Users can manage their own preview tracking" 
ON public.daily_banner_previews 
FOR ALL 
USING (auth.uid() = user_id);

CREATE POLICY "Admin can view all preview tracking" 
ON public.daily_banner_previews 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.owner_config 
  WHERE owner_user_id = auth.uid()
));

-- RLS Policies for banner_analytics
CREATE POLICY "Users can manage their own banner analytics" 
ON public.banner_analytics 
FOR ALL 
USING (auth.uid() = user_id);

CREATE POLICY "Admin can view all banner analytics" 
ON public.banner_analytics 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.owner_config 
  WHERE owner_user_id = auth.uid()
));

-- RLS Policies for banner_test_results
CREATE POLICY "Users can manage their own test results" 
ON public.banner_test_results 
FOR ALL 
USING (auth.uid() = user_id);

CREATE POLICY "Admin can view all test results" 
ON public.banner_test_results 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.owner_config 
  WHERE owner_user_id = auth.uid()
));

-- Create indexes for performance
CREATE INDEX idx_daily_banner_previews_user_date ON public.daily_banner_previews(user_id, date);
CREATE INDEX idx_banner_analytics_user_created ON public.banner_analytics(user_id, created_at DESC);
CREATE INDEX idx_banner_test_results_user_created ON public.banner_test_results(user_id, created_at DESC);

-- Create triggers for updated_at
CREATE OR REPLACE FUNCTION public.update_daily_banner_previews_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$function$;

CREATE TRIGGER update_daily_banner_previews_updated_at
BEFORE UPDATE ON public.daily_banner_previews
FOR EACH ROW EXECUTE FUNCTION public.update_daily_banner_previews_updated_at();

-- Function to check daily preview limits
CREATE OR REPLACE FUNCTION public.check_daily_preview_limit(p_user_id UUID)
RETURNS TABLE(
  can_preview BOOLEAN,
  previews_used INTEGER,
  previews_limit INTEGER,
  reset_time TIMESTAMP WITH TIME ZONE
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  v_previews_used INTEGER := 0;
  v_is_pro BOOLEAN := false;
  v_has_api_key BOOLEAN := false;
  v_daily_limit INTEGER := 1; -- Default free tier limit
BEGIN
  -- Check if user has Pro features or own API key
  SELECT EXISTS(
    SELECT 1 FROM public.user_api_keys 
    WHERE user_id = p_user_id 
    AND api_provider = 'openai' 
    AND is_active = true
  ) INTO v_has_api_key;
  
  -- Check current usage for today
  SELECT COALESCE(previews_used, 0) 
  INTO v_previews_used
  FROM public.daily_banner_previews 
  WHERE user_id = p_user_id AND date = CURRENT_DATE;
  
  -- Set limits based on user tier
  IF v_has_api_key THEN
    v_daily_limit := 999; -- Unlimited for users with own API keys
  ELSE
    v_daily_limit := 1; -- Free tier: 1 per day
  END IF;
  
  RETURN QUERY SELECT 
    (v_previews_used < v_daily_limit) as can_preview,
    v_previews_used as previews_used,
    v_daily_limit as previews_limit,
    (CURRENT_DATE + INTERVAL '1 day')::timestamp with time zone as reset_time;
END;
$function$;

-- Function to increment preview usage
CREATE OR REPLACE FUNCTION public.increment_preview_usage(p_user_id UUID, p_customer_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  v_can_preview BOOLEAN;
BEGIN
  -- Check if user can preview
  SELECT can_preview INTO v_can_preview
  FROM public.check_daily_preview_limit(p_user_id);
  
  IF NOT v_can_preview THEN
    RETURN false;
  END IF;
  
  -- Insert or update preview usage
  INSERT INTO public.daily_banner_previews (user_id, customer_id, date, previews_used, last_preview_at)
  VALUES (p_user_id, p_customer_id, CURRENT_DATE, 1, now())
  ON CONFLICT (user_id, date) 
  DO UPDATE SET 
    previews_used = daily_banner_previews.previews_used + 1,
    last_preview_at = now(),
    updated_at = now();
    
  RETURN true;
END;
$function$;