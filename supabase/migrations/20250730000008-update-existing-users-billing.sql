-- Update existing users with default billing plan data
-- This migration ensures all existing users have the required billing plan fields

-- First, let's check what users exist and their current plan status
DO $$
DECLARE
    user_record RECORD;
    default_plan_id UUID;
BEGIN
    -- Get the default free plan ID
    SELECT id INTO default_plan_id 
    FROM billing_plans 
    WHERE name = 'Free' 
    LIMIT 1;
    
    -- If no free plan exists, create one
    IF default_plan_id IS NULL THEN
        INSERT INTO billing_plans (name, price_usd, description, scan_frequency_minutes, max_channels, max_articles_per_month, max_users, active)
        VALUES ('Free', 0.00, 'Basic plan for getting started', 720, 2, 10, 1, true)
        RETURNING id INTO default_plan_id;
    END IF;
    
    -- Update all existing customers with default billing plan data
    UPDATE customers 
    SET 
        plan = COALESCE(plan, 'free'),
        plan_id = COALESCE(plan_id, default_plan_id),
        articles_per_month = COALESCE(articles_per_month, 10),
        youtube_channels_limit = COALESCE(youtube_channels_limit, 2),
        current_period_start = COALESCE(current_period_start, date_trunc('month', NOW())),
        current_period_end = COALESCE(current_period_end, (date_trunc('month', NOW()) + INTERVAL '1 month' - INTERVAL '1 day'))
    WHERE 
        plan IS NULL 
        OR plan_id IS NULL 
        OR articles_per_month IS NULL 
        OR youtube_channels_limit IS NULL 
        OR current_period_start IS NULL 
        OR current_period_end IS NULL;
    
    -- Log the update
    RAISE NOTICE 'Updated existing customers with default billing plan data';
    
    -- Show summary of what was updated
    SELECT COUNT(*) INTO user_record
    FROM customers 
    WHERE plan = 'free' AND articles_per_month = 10;
    
    RAISE NOTICE 'Total customers with free plan: %', user_record.count;
    
END $$;

-- Create a function to ensure new users get proper billing data
CREATE OR REPLACE FUNCTION ensure_user_billing_data(p_user_id UUID)
RETURNS VOID AS $$
DECLARE
    customer_record RECORD;
    default_plan_id UUID;
BEGIN
    -- Get the default free plan ID
    SELECT id INTO default_plan_id 
    FROM billing_plans 
    WHERE name = 'Free' AND active = true
    LIMIT 1;
    
    -- If no free plan exists, create one
    IF default_plan_id IS NULL THEN
        INSERT INTO billing_plans (name, price_usd, description, scan_frequency_minutes, max_channels, max_articles_per_month, max_users, active)
        VALUES ('Free', 0.00, 'Basic plan for getting started', 720, 2, 10, 1, true)
        RETURNING id INTO default_plan_id;
    END IF;
    
    -- Get customer record
    SELECT * INTO customer_record
    FROM customers 
    WHERE user_id = p_user_id;
    
    -- If customer exists but missing billing data, update it
    IF customer_record.id IS NOT NULL THEN
        UPDATE customers 
        SET 
            plan = COALESCE(plan, 'free'),
            plan_id = COALESCE(plan_id, default_plan_id),
            articles_per_month = COALESCE(articles_per_month, 10),
            youtube_channels_limit = COALESCE(youtube_channels_limit, 2),
            current_period_start = COALESCE(current_period_start, date_trunc('month', NOW())),
            current_period_end = COALESCE(current_period_end, (date_trunc('month', NOW()) + INTERVAL '1 month' - INTERVAL '1 day'))
        WHERE id = customer_record.id
        AND (
            plan IS NULL 
            OR plan_id IS NULL 
            OR articles_per_month IS NULL 
            OR youtube_channels_limit IS NULL 
            OR current_period_start IS NULL 
            OR current_period_end IS NULL
        );
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION ensure_user_billing_data(UUID) TO authenticated;

-- Create a trigger to ensure billing data for new users
CREATE OR REPLACE FUNCTION handle_new_user_billing()
RETURNS TRIGGER AS $$
BEGIN
    -- Call the function to ensure billing data
    PERFORM ensure_user_billing_data(NEW.id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for new users
DROP TRIGGER IF EXISTS on_auth_user_created_billing ON auth.users;
CREATE TRIGGER on_auth_user_created_billing
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user_billing();

-- Update the existing handle_new_user function to include billing data
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
    default_plan_id UUID;
BEGIN
    -- Get the default free plan ID
    SELECT id INTO default_plan_id 
    FROM billing_plans 
    WHERE name = 'Free' AND active = true
    LIMIT 1;
    
    -- If no free plan exists, create one
    IF default_plan_id IS NULL THEN
        INSERT INTO billing_plans (name, price_usd, description, scan_frequency_minutes, max_channels, max_articles_per_month, max_users, active)
        VALUES ('Free', 0.00, 'Basic plan for getting started', 720, 2, 10, 1, true)
        RETURNING id INTO default_plan_id;
    END IF;

    -- Create customer record with billing data
    INSERT INTO public.customers (
        user_id, 
        email, 
        full_name,
        plan,
        plan_id,
        articles_per_month,
        youtube_channels_limit,
        current_period_start,
        current_period_end
    )
    VALUES (
        new.id, 
        new.email, 
        new.raw_user_meta_data->>'full_name',
        'free',
        default_plan_id,
        10,
        2,
        date_trunc('month', NOW()),
        (date_trunc('month', NOW()) + INTERVAL '1 month' - INTERVAL '1 day')
    );
    
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 