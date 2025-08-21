-- Cleanup publishing_queue for yacov@ygl.co.il
-- This was missed in the previous cleanup

DO $$
DECLARE
    target_user_id UUID;
BEGIN
    -- Get the user_id for yacov@ygl.co.il
    SELECT id INTO target_user_id 
    FROM auth.users 
    WHERE email = 'yacov@ygl.co.il';
    
    -- Only proceed if we found the user
    IF target_user_id IS NOT NULL THEN
        
        -- Clean up publishing_queue table
        DELETE FROM publishing_queue 
        WHERE user_id = target_user_id;
        
        -- Log the cleanup
        RAISE NOTICE 'Cleaned up publishing_queue for user yacov@ygl.co.il (user_id: %)', target_user_id;
        
    ELSE
        RAISE NOTICE 'User yacov@ygl.co.il not found';
    END IF;
END $$;

-- Verify cleanup by showing counts
SELECT 
    'publishing_queue' as table_name,
    COUNT(*) as remaining_count
FROM publishing_queue pq
JOIN auth.users u ON pq.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'articles' as table_name,
    COUNT(*) as remaining_count
FROM articles a
JOIN auth.users u ON a.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'article_previews' as table_name,
    COUNT(*) as remaining_count
FROM article_previews ap
JOIN auth.users u ON ap.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'processing' as table_name,
    COUNT(*) as remaining_count
FROM processing p
JOIN auth.users u ON p.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'; 