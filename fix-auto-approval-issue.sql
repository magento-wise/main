-- Fix Auto-Approval Issue
-- This script will disable the auto-approval trigger and reset some approved previews back to pending

-- 1. DISABLE THE AUTO-APPROVAL TRIGGER
DROP TRIGGER IF EXISTS trigger_move_approved_preview ON article_previews;

-- 2. RESET RECENTLY APPROVED PREVIEWS BACK TO PENDING (last 7 days)
UPDATE article_previews 
SET 
    status = 'pending',
    approved_at = NULL,
    generation_article_id = NULL,
    moved_to_generation_at = NULL
WHERE status = 'approved' 
AND approved_at >= NOW() - INTERVAL '7 days'
AND generation_article_id IS NULL; -- Only reset those that don't have linked articles

-- 3. DELETE ANY ORPHANED ARTICLES (articles without content that were auto-created)
DELETE FROM articles 
WHERE preview_id IN (
    SELECT id FROM article_previews 
    WHERE status = 'pending' 
    AND approved_at IS NULL
)
AND (content IS NULL OR content = '');

-- 4. VERIFY THE FIX
SELECT 
    'PREVIEW STATUS AFTER FIX' as check_type,
    status,
    COUNT(*) as count
FROM article_previews 
GROUP BY status
ORDER BY count DESC;

-- 5. SHOW PENDING PREVIEWS THAT SHOULD NOW APPEAR IN NEW SUGGESTIONS
SELECT 
    'PENDING PREVIEWS FOR NEW SUGGESTIONS' as check_type,
    id,
    suggested_title,
    created_at,
    user_id,
    customer_id
FROM article_previews 
WHERE status = 'pending'
ORDER BY created_at DESC
LIMIT 10; 