-- Create billing_plans table
CREATE TABLE public.billing_plans (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    price_usd DECIMAL(10,2) NOT NULL,
    description TEXT,
    scan_frequency_minutes INTEGER NOT NULL DEFAULT 360, -- 6 hours default
    max_channels INTEGER NOT NULL DEFAULT 5,
    max_articles_per_month INTEGER NOT NULL DEFAULT 50,
    max_users INTEGER NOT NULL DEFAULT 1,
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create user_plan_overrides table
CREATE TABLE public.user_plan_overrides (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    plan_id UUID NOT NULL REFERENCES public.billing_plans(id) ON DELETE CASCADE,
    articles_per_month_override INTEGER,
    max_channels_override INTEGER,
    scan_frequency_override INTEGER,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(user_id, plan_id)
);

-- Add plan_id to customers table if it doesn't exist
ALTER TABLE public.customers 
ADD COLUMN IF NOT EXISTS plan_id UUID REFERENCES public.billing_plans(id);

-- Add scan tracking columns to youtube_channels if they don't exist
ALTER TABLE public.youtube_channels 
ADD COLUMN IF NOT EXISTS last_scan_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS next_scan_at TIMESTAMP WITH TIME ZONE;

-- Enable RLS on new tables
ALTER TABLE public.billing_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_plan_overrides ENABLE ROW LEVEL SECURITY;

-- Create policies for billing_plans
CREATE POLICY "Owner can manage all billing plans" 
ON public.billing_plans 
FOR ALL 
USING (EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_user_id = auth.uid()
));

CREATE POLICY "Anyone can view active billing plans" 
ON public.billing_plans 
FOR SELECT 
USING (active = true);

-- Create policies for user_plan_overrides
CREATE POLICY "Owner can manage all user overrides" 
ON public.user_plan_overrides 
FOR ALL 
USING (EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_user_id = auth.uid()
));

CREATE POLICY "Users can view their own overrides" 
ON public.user_plan_overrides 
FOR SELECT 
USING (auth.uid() = user_id);

-- Create trigger functions for updated_at
CREATE OR REPLACE FUNCTION update_billing_plans_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_user_plan_overrides_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers
CREATE TRIGGER update_billing_plans_updated_at
    BEFORE UPDATE ON public.billing_plans
    FOR EACH ROW
    EXECUTE FUNCTION update_billing_plans_updated_at();

CREATE TRIGGER update_user_plan_overrides_updated_at
    BEFORE UPDATE ON public.user_plan_overrides
    FOR EACH ROW
    EXECUTE FUNCTION update_user_plan_overrides_updated_at();

-- Insert default billing plans
INSERT INTO public.billing_plans (name, price_usd, description, scan_frequency_minutes, max_channels, max_articles_per_month, max_users) VALUES
('Free', 0.00, 'Basic plan for getting started', 720, 2, 10, 1), -- 12 hours
('Starter', 29.00, 'Perfect for individual creators', 360, 5, 50, 1), -- 6 hours
('Pro', 79.00, 'For growing businesses', 180, 15, 200, 3), -- 3 hours
('Agency', 199.00, 'For agencies managing multiple clients', 60, 50, 1000, 10); -- 1 hour

-- Function to get user effective limits
CREATE OR REPLACE FUNCTION get_user_effective_limits(p_user_id UUID)
RETURNS TABLE(
    max_channels INTEGER,
    max_articles_per_month INTEGER,
    scan_frequency_minutes INTEGER,
    plan_name TEXT
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    user_customer_record RECORD;
    user_override_record RECORD;
    plan_record RECORD;
BEGIN
    -- Get customer record
    SELECT * INTO user_customer_record 
    FROM public.customers 
    WHERE user_id = p_user_id 
    LIMIT 1;
    
    -- If no customer record, return default free plan limits
    IF user_customer_record.id IS NULL THEN
        SELECT * INTO plan_record 
        FROM public.billing_plans 
        WHERE name = 'Free' AND active = true 
        LIMIT 1;
        
        RETURN QUERY SELECT 
            plan_record.max_channels,
            plan_record.max_articles_per_month,
            plan_record.scan_frequency_minutes,
            plan_record.name;
        RETURN;
    END IF;
    
    -- Get plan record
    IF user_customer_record.plan_id IS NOT NULL THEN
        SELECT * INTO plan_record 
        FROM public.billing_plans 
        WHERE id = user_customer_record.plan_id AND active = true;
    END IF;
    
    -- If no plan assigned or plan not found, use free plan
    IF plan_record.id IS NULL THEN
        SELECT * INTO plan_record 
        FROM public.billing_plans 
        WHERE name = 'Free' AND active = true 
        LIMIT 1;
    END IF;
    
    -- Check for user overrides
    SELECT * INTO user_override_record 
    FROM public.user_plan_overrides 
    WHERE user_id = p_user_id AND plan_id = plan_record.id 
    LIMIT 1;
    
    -- Return effective limits (override if exists, otherwise plan defaults)
    RETURN QUERY SELECT 
        COALESCE(user_override_record.max_channels_override, plan_record.max_channels),
        COALESCE(user_override_record.articles_per_month_override, plan_record.max_articles_per_month),
        COALESCE(user_override_record.scan_frequency_override, plan_record.scan_frequency_minutes),
        plan_record.name;
END;
$$;