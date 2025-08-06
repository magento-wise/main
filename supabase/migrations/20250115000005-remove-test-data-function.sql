-- REMOVE TEST DATA FUNCTION AND CLEANUP MOCK DATA
-- This migration removes the create-test-data function and cleans up any test data

-- Step 1: Remove ALL test data created by the create-test-data function
DELETE FROM articles 
WHERE title LIKE '%Test Article%' 
   OR title LIKE '%Content Pipeline Test%'
   OR content LIKE '%test article%'
   OR content LIKE '%Content Pipeline Test%';

DELETE FROM article_previews 
WHERE video_title LIKE '%Test Video%'
   OR video_title LIKE '%Content Pipeline Test%'
   OR suggested_title LIKE '%Test%'
   OR summary LIKE '%test preview%'
   OR channel_name LIKE '%Test Channel%';

-- Step 2: Remove test customers created by the function
DELETE FROM customers 
WHERE email = 'test@example.com'
   OR full_name = 'Test Customer';

-- Step 3: Clean up any orphaned data
DELETE FROM articles 
WHERE customer_id NOT IN (SELECT id FROM customers);

DELETE FROM article_previews 
WHERE customer_id NOT IN (SELECT id FROM customers);

-- Step 4: Verify cleanup
DO $$
DECLARE
    test_articles_count INTEGER;
    test_previews_count INTEGER;
    test_customers_count INTEGER;
BEGIN
    -- Count remaining test data
    SELECT COUNT(*) INTO test_articles_count 
    FROM articles 
    WHERE title LIKE '%Test%' OR content LIKE '%test%';
    
    SELECT COUNT(*) INTO test_previews_count 
    FROM article_previews 
    WHERE video_title LIKE '%Test%' OR suggested_title LIKE '%Test%';
    
    SELECT COUNT(*) INTO test_customers_count 
    FROM customers 
    WHERE email = 'test@example.com' OR full_name = 'Test Customer';
    
    RAISE NOTICE 'CLEANUP RESULTS - Test Articles: %, Test Previews: %, Test Customers: %', 
        test_articles_count, test_previews_count, test_customers_count;
        
    IF test_articles_count > 0 OR test_previews_count > 0 OR test_customers_count > 0 THEN
        RAISE NOTICE '⚠️ WARNING: Some test data still remains!';
    ELSE
        RAISE NOTICE '✅ SUCCESS: All test data removed!';
    END IF;
END $$;

-- Step 5: Show final counts for yacov@ygl.co.il
SELECT 
    'yacov_articles' as table_name,
    COUNT(*) as remaining_count
FROM articles a
JOIN auth.users u ON a.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'yacov_previews' as table_name,
    COUNT(*) as remaining_count
FROM article_previews ap
JOIN auth.users u ON ap.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'total_articles' as table_name,
    COUNT(*) as remaining_count
FROM articles

UNION ALL

SELECT 
    'total_previews' as table_name,
    COUNT(*) as remaining_count
FROM article_previews;

-- Step 6: Show any remaining test data (should be 0)
SELECT 
    'remaining_test_articles' as data_type,
    COUNT(*) as count
FROM articles 
WHERE title LIKE '%Test%' OR content LIKE '%test%'

UNION ALL

SELECT 
    'remaining_test_previews' as data_type,
    COUNT(*) as count
FROM article_previews 
WHERE video_title LIKE '%Test%' OR suggested_title LIKE '%Test%'

UNION ALL

SELECT 
    'remaining_test_customers' as data_type,
    COUNT(*) as count
FROM customers 
WHERE email = 'test@example.com' OR full_name = 'Test Customer'; 