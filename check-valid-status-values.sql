-- Check valid status values in articles table
-- This will help us understand what status values are allowed

-- 1. Check the enum type definition
SELECT 
    'ENUM TYPE CHECK' as info,
    t.typname as enum_name,
    e.enumlabel as enum_value
FROM pg_type t 
JOIN pg_enum e ON t.oid = e.enumtypid  
WHERE t.typname = 'content_status'
ORDER BY e.enumsortorder;

-- 2. Check current status values in articles table
SELECT 
    'CURRENT STATUS VALUES' as info,
    status,
    COUNT(*) as count
FROM articles 
GROUP BY status
ORDER BY count DESC;

-- 3. Check workflow_stage values
SELECT 
    'CURRENT WORKFLOW STAGE VALUES' as info,
    workflow_stage,
    COUNT(*) as count
FROM articles 
GROUP BY workflow_stage
ORDER BY count DESC;

-- 4. Check for any articles with 'ready_for_review' status
SELECT 
    'ARTICLES WITH READY_FOR_REVIEW STATUS' as info,
    COUNT(*) as count
FROM articles 
WHERE status = 'ready_for_review' OR workflow_stage = 'ready_for_review';

-- 5. Show sample articles with different statuses
SELECT 
    'SAMPLE ARTICLES BY STATUS' as info,
    id,
    title,
    status,
    workflow_stage,
    created_at
FROM articles 
WHERE status IS NOT NULL
ORDER BY created_at DESC
LIMIT 10; 