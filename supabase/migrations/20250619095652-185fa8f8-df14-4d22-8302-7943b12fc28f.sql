
-- Create a table for storing user banner/visual design settings
CREATE TABLE public.user_banner_settings (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
    
    -- Primary brand colors
    primary_brand_color text,
    secondary_brand_color text,
    accent_color text,
    
    -- Visual design settings
    design_style text, -- modern, professional, minimal, creative, tech, corporate
    visual_mood text, -- energetic, calm, sophisticated, playful, authoritative
    business_industry text,
    
    -- Banner-specific settings
    banner_style text DEFAULT 'abstract', -- abstract, geometric, organic, tech, artistic
    color_intensity text DEFAULT 'moderate', -- subtle, moderate, vibrant
    complexity_level text DEFAULT 'moderate', -- simple, moderate, complex
    preferred_elements text[], -- array of preferred visual elements
    avoid_elements text[], -- array of elements to avoid
    inspiration_keywords text[], -- keywords for inspiration
    
    -- Brand usage guidelines
    brand_color_usage text,
    visual_elements text[],
    
    -- AI service settings
    default_ai_service text DEFAULT 'dalle', -- dalle, midjourney, stable-diffusion, etc
    ai_service_settings jsonb DEFAULT '{}', -- service-specific settings
    
    -- Metadata
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

-- Create index for faster queries
CREATE INDEX idx_user_banner_settings_user_id ON public.user_banner_settings(user_id);
CREATE INDEX idx_user_banner_settings_customer_id ON public.user_banner_settings(customer_id);

-- Enable Row Level Security
ALTER TABLE public.user_banner_settings ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own banner settings"
    ON public.user_banner_settings
    FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own banner settings"
    ON public.user_banner_settings
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own banner settings"
    ON public.user_banner_settings
    FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own banner settings"
    ON public.user_banner_settings
    FOR DELETE
    USING (auth.uid() = user_id);

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_user_banner_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_user_banner_settings_updated_at_trigger
    BEFORE UPDATE ON public.user_banner_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_user_banner_settings_updated_at();

-- Create table for storing individual article banners
CREATE TABLE public.article_banners (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
    
    -- Banner generation details
    banner_url text,
    banner_prompt text,
    ai_service_used text,
    generation_settings jsonb DEFAULT '{}',
    
    -- Banner metadata
    banner_width integer,
    banner_height integer,
    file_size_bytes integer,
    file_format text, -- png, jpg, webp, etc
    
    -- Status and tracking
    generation_status text DEFAULT 'pending', -- pending, generating, completed, failed
    generation_started_at timestamp with time zone,
    generation_completed_at timestamp with time zone,
    error_message text,
    
    -- Metadata
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

-- Create indexes
CREATE INDEX idx_article_banners_article_id ON public.article_banners(article_id);
CREATE INDEX idx_article_banners_user_id ON public.article_banners(user_id);
CREATE INDEX idx_article_banners_customer_id ON public.article_banners(customer_id);
CREATE INDEX idx_article_banners_status ON public.article_banners(generation_status);

-- Enable Row Level Security
ALTER TABLE public.article_banners ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for article_banners
CREATE POLICY "Users can view their own article banners"
    ON public.article_banners
    FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own article banners"
    ON public.article_banners
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own article banners"
    ON public.article_banners
    FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own article banners"
    ON public.article_banners
    FOR DELETE
    USING (auth.uid() = user_id);

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_article_banners_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_article_banners_updated_at_trigger
    BEFORE UPDATE ON public.article_banners
    FOR EACH ROW
    EXECUTE FUNCTION update_article_banners_updated_at();
