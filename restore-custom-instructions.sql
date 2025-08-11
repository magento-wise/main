-- Restore Custom Instructions for All Users
-- This script restores custom instructions for all existing users

-- Step 1: Get all users and create custom instructions
DO $$
DECLARE
    user_record RECORD;
BEGIN
    FOR user_record IN 
        SELECT u.id as user_id, u.email, c.full_name, c.company_name
        FROM auth.users u
        JOIN public.customers c ON u.id = c.user_id
        ORDER BY u.email
    LOOP
        -- Create custom instructions for each user
        INSERT INTO public.custom_instructions (
            user_id,
            instruction_type,
            instruction_content,
            is_active
        ) VALUES 
        -- Article tone instructions
        (user_record.user_id, 'article_tone', 
         CASE 
             WHEN user_record.email = 'miron@it-guru.co.il' THEN 'Professional and technical tone, focus on IT solutions and business technology'
             WHEN user_record.email = 'yacov@ygl.co.il' THEN 'Business-focused and strategic tone, emphasis on growth and success'
             ELSE 'Professional and engaging tone, focus on providing value to the audience'
         END, true),
        
        -- Target audience instructions
        (user_record.user_id, 'target_audience', 
         CASE 
             WHEN user_record.email = 'miron@it-guru.co.il' THEN 'IT professionals, business owners, and technology decision makers'
             WHEN user_record.email = 'yacov@ygl.co.il' THEN 'Business owners, entrepreneurs, and growth-focused professionals'
             ELSE 'Professionals and decision makers in their respective industries'
         END, true),
        
        -- Content style instructions
        (user_record.user_id, 'content_style', 
         CASE 
             WHEN user_record.email = 'miron@it-guru.co.il' THEN 'Educational, solution-focused, with practical examples and actionable insights'
             WHEN user_record.email = 'yacov@ygl.co.il' THEN 'Strategic, growth-oriented, with business insights and success stories'
             ELSE 'Informative, engaging, with practical insights and clear takeaways'
         END, true),
        
        -- SEO focus instructions
        (user_record.user_id, 'seo_focus', 
         CASE 
             WHEN user_record.email = 'miron@it-guru.co.il' THEN 'Focus on long-tail keywords related to IT solutions, business technology, and digital transformation'
             WHEN user_record.email = 'yacov@ygl.co.il' THEN 'Focus on business growth, entrepreneurship, and strategic business keywords'
             ELSE 'Focus on industry-specific keywords and trending topics in their field'
         END, true)
        
        ON CONFLICT (user_id, instruction_type) DO UPDATE SET
            instruction_content = EXCLUDED.instruction_content,
            is_active = EXCLUDED.is_active,
            updated_at = NOW();
        
        RAISE NOTICE 'Created custom instructions for user: %', user_record.email;
    END LOOP;
END $$;

-- Step 2: Verify restoration
SELECT 
    'CUSTOM INSTRUCTIONS RESTORED' as step,
    COUNT(*) as total_instructions_created,
    COUNT(DISTINCT user_id) as users_with_instructions
FROM public.custom_instructions;

-- Step 3: Show all custom instructions by user
SELECT 
    'CUSTOM INSTRUCTIONS BY USER' as step,
    c.email as user_email,
    ci.instruction_type,
    ci.instruction_content,
    ci.is_active
FROM public.custom_instructions ci
JOIN public.customers c ON ci.user_id = c.user_id
ORDER BY c.email, ci.instruction_type;

-- Step 4: Final status check
SELECT 
    'FINAL STATUS WITH INSTRUCTIONS' as step,
    (SELECT COUNT(*) FROM auth.users) as users_count,
    (SELECT COUNT(*) FROM public.customers) as customers_count,
    (SELECT COUNT(*) FROM public.youtube_channels) as channels_count,
    (SELECT COUNT(*) FROM public.custom_instructions) as instructions_count,
    (SELECT COUNT(DISTINCT user_id) FROM public.custom_instructions) as users_with_instructions;
