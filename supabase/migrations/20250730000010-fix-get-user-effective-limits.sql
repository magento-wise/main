-- Fix get_user_effective_limits function to prevent "record is not assigned yet" error
CREATE OR REPLACE FUNCTION public.get_user_effective_limits(p_user_id uuid)
RETURNS TABLE(max_channels integer, max_articles_per_month integer, scan_frequency_minutes integer, plan_name text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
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
    
    -- Initialize plan_record with free plan defaults
    SELECT * INTO plan_record 
    FROM public.billing_plans 
    WHERE name = 'Free' AND active = true 
    LIMIT 1;
    
    -- If no customer record, return default free plan limits
    IF user_customer_record.id IS NULL THEN
        RETURN QUERY SELECT 
            plan_record.max_channels,
            plan_record.max_articles_per_month,
            plan_record.scan_frequency_minutes,
            plan_record.name;
        RETURN;
    END IF;
    
    -- Get plan record if customer has a plan_id
    IF user_customer_record.plan_id IS NOT NULL THEN
        SELECT * INTO plan_record 
        FROM public.billing_plans 
        WHERE id = user_customer_record.plan_id AND active = true;
        
        -- If plan not found, fall back to free plan
        IF plan_record.id IS NULL THEN
            SELECT * INTO plan_record 
            FROM public.billing_plans 
            WHERE name = 'Free' AND active = true 
            LIMIT 1;
        END IF;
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
$function$; 