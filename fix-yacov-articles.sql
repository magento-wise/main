-- Fix articles stuck in processing for yacov@ygl.co.il
-- This script will move articles to the correct workflow stages

-- 1. First, let's see the current state for yacov@ygl.co.il
SELECT 
    'CURRENT STATE FOR YACOV:' as info,
    workflow_stage,
    status,
    COUNT(*) as count,
    MIN(created_at) as oldest,
    MAX(created_at) as newest
FROM articles 
WHERE customer_id IN (
    SELECT id FROM customers WHERE user_id = (
        SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il' LIMIT 1
    )
)
GROUP BY workflow_stage, status
ORDER BY workflow_stage, status;

-- 2. Move articles with content to awaiting_final_approval
UPDATE articles 
SET 
    workflow_stage = 'awaiting_final_approval',
    full_article_generated_at = COALESCE(full_article_generated_at, NOW()),
    status = 'pending'
WHERE workflow_stage IN ('queued_for_generation', 'generating_full_article')
    AND content IS NOT NULL 
    AND content != ''
    AND content != 'null'
    AND customer_id IN (
        SELECT id FROM customers WHERE user_id = (
            SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il' LIMIT 1
        )
    );

-- 3. Reset articles without content back to queued_for_generation for proper processing
UPDATE articles 
SET 
    workflow_stage = 'queued_for_generation',
    status = 'pending',
    content = NULL,
    full_article_generated_at = NULL
WHERE workflow_stage IN ('queued_for_generation', 'generating_full_article')
    AND (content IS NULL OR content = '' OR content = 'null')
    AND customer_id IN (
        SELECT id FROM customers WHERE user_id = (
            SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il' LIMIT 1
        )
    );

-- 4. Fix any articles stuck in generating status
UPDATE articles 
SET 
    status = 'pending'
WHERE workflow_stage IN ('queued_for_generation', 'generating_full_article')
    AND status = 'generating'
    AND customer_id IN (
        SELECT id FROM customers WHERE user_id = (
            SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il' LIMIT 1
        )
    );

-- 5. Show the results after the fix
SELECT 
    'AFTER FIX - YACOV ARTICLES:' as info,
    workflow_stage,
    status,
    COUNT(*) as count
FROM articles 
WHERE customer_id IN (
    SELECT id FROM customers WHERE user_id = (
        SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il' LIMIT 1
    )
)
GROUP BY workflow_stage, status
ORDER BY workflow_stage, status;

-- 6. Trigger the article generation process for queued articles
-- This will start processing the articles that were reset
SELECT 
    'ARTICLES READY FOR GENERATION:' as info,
    COUNT(*) as count
FROM articles 
WHERE workflow_stage = 'queued_for_generation'
    AND status = 'pending'
    AND customer_id IN (
        SELECT id FROM customers WHERE user_id = (
            SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il' LIMIT 1
        )
    ); 