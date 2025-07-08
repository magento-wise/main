-- Create tables for storing user-specific prompts and platform defaults

-- Platform default prompts table (managed by admin)
CREATE TABLE public.platform_default_prompts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  prompt_type text NOT NULL, -- 'article_generation', 'banner_generation', 'claude_enhancement', etc.
  prompt_name text NOT NULL,
  prompt_content text NOT NULL,
  version text NOT NULL DEFAULT '1.0.0',
  is_active boolean NOT NULL DEFAULT true,
  description text,
  metadata jsonb DEFAULT '{}',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  
  UNIQUE(prompt_type, prompt_name, version)
);

-- User-specific prompt overrides table
CREATE TABLE public.user_prompt_overrides (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  customer_id uuid NOT NULL,
  prompt_type text NOT NULL, -- matches platform_default_prompts.prompt_type
  prompt_name text NOT NULL, -- matches platform_default_prompts.prompt_name
  custom_prompt_content text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  metadata jsonb DEFAULT '{}',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  
  UNIQUE(user_id, prompt_type, prompt_name)
);

-- Banner generation prompts table
CREATE TABLE public.banner_generation_prompts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  customer_id uuid NOT NULL,
  prompt_name text NOT NULL DEFAULT 'default',
  base_prompt_template text NOT NULL,
  custom_instructions text,
  technical_specifications text,
  style_preferences jsonb DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  
  UNIQUE(user_id, prompt_name)
);

-- Enable Row Level Security
ALTER TABLE public.platform_default_prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_prompt_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banner_generation_prompts ENABLE ROW LEVEL SECURITY;

-- RLS Policies for platform_default_prompts
CREATE POLICY "Admin can manage platform default prompts" 
ON public.platform_default_prompts 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM public.owner_config 
  WHERE owner_user_id = auth.uid()
));

CREATE POLICY "Users can view active platform default prompts" 
ON public.platform_default_prompts 
FOR SELECT 
USING (is_active = true);

-- RLS Policies for user_prompt_overrides
CREATE POLICY "Users can manage their own prompt overrides" 
ON public.user_prompt_overrides 
FOR ALL 
USING (auth.uid() = user_id);

CREATE POLICY "Admin can view all prompt overrides" 
ON public.user_prompt_overrides 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.owner_config 
  WHERE owner_user_id = auth.uid()
));

-- RLS Policies for banner_generation_prompts
CREATE POLICY "Users can manage their own banner prompts" 
ON public.banner_generation_prompts 
FOR ALL 
USING (auth.uid() = user_id);

CREATE POLICY "Admin can view all banner prompts" 
ON public.banner_generation_prompts 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.owner_config 
  WHERE owner_user_id = auth.uid()
));

-- Create updated_at triggers
CREATE OR REPLACE FUNCTION public.update_platform_default_prompts_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_user_prompt_overrides_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_banner_generation_prompts_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$function$;

-- Create triggers
CREATE TRIGGER update_platform_default_prompts_updated_at
BEFORE UPDATE ON public.platform_default_prompts
FOR EACH ROW EXECUTE FUNCTION public.update_platform_default_prompts_updated_at();

CREATE TRIGGER update_user_prompt_overrides_updated_at
BEFORE UPDATE ON public.user_prompt_overrides
FOR EACH ROW EXECUTE FUNCTION public.update_user_prompt_overrides_updated_at();

CREATE TRIGGER update_banner_generation_prompts_updated_at
BEFORE UPDATE ON public.banner_generation_prompts
FOR EACH ROW EXECUTE FUNCTION public.update_banner_generation_prompts_updated_at();

-- Insert default platform prompts
INSERT INTO public.platform_default_prompts (prompt_type, prompt_name, prompt_content, description) VALUES 
('article_generation', 'default_system', 'You are an expert content writer who creates high-quality, SEO-optimized articles from video transcripts. Your goal is to transform spoken content into engaging, well-structured written articles that maintain the original insights while improving readability and search engine optimization.', 'Default system prompt for article generation'),

('article_generation', 'claude_enhancement', 'As a professional content editor and SEO specialist, your task is to enhance and refine articles to maximize their impact, readability, and search engine optimization. Focus on improving structure, flow, keyword optimization, and overall quality while maintaining the original voice and message.', 'Claude enhancement prompt for article refinement'),

('banner_generation', 'default_template', 'Create a professional banner image specifically for an article titled "{article_title}" with the following key message: "{article_excerpt}" covering topics related to: {article_content} in the {article_category} category focusing on {article_topic}. Use a {design_style} design style with a {visual_mood} mood. Create {banner_style} visual elements. Use these brand colors: {brand_colors}. Color intensity should be {color_intensity}. Keep the composition {complexity_level} in complexity. Include these visual elements: {preferred_elements}. Avoid these elements: {avoid_elements}. Draw inspiration from: {inspiration_keywords} as they relate to the article topic. This is for the {business_industry} industry. {custom_prompt} {technical_specs} Create a horizontal banner that visually represents the specific content and themes of this article about "{article_title}". The image should be immediately recognizable as relating to this particular article subject matter. No text overlays needed.', 'Default banner generation template with variable placeholders'),

('youtube_analysis', 'channel_extraction', 'Analyze the provided YouTube channel data and extract key insights about content strategy, audience engagement, and topical focus. Provide structured analysis that can be used for content recommendation and strategy development.', 'Default prompt for YouTube channel analysis and recommendations');

-- Insert default banner prompt for users (this will be used as fallback)
-- We'll let users create their own when they first access banner settings