-- 🧪 TEST USER PLAN FIX
-- This script tests if the unlimited plan fix worked

-- Test 1: Check if user can now add channels (simulate the check)
SELECT 
    '🧪 TEST 1: CHANNEL LIMIT CHECK' as test_name,
    c.email,
    c.plan,
    bp.name as billing_plan_name,
    bp.max_channels as plan_channel_limit,
    (SELECT COUNT(*) FROM youtube_channels yc WHERE yc.user_id = c.user_id) as current_channels,
    CASE 
        WHEN bp.max_channels > (SELECT COUNT(*) FROM youtube_channels yc WHERE yc.user_id = c.user_id)
        THEN '✅ CAN ADD MORE CHANNELS'
        ELSE '❌ STILL HIT LIMIT'
    END as can_add_channels
FROM customers c
LEFT JOIN billing_plans bp ON c.plan_id = bp.id
WHERE c.email = 'miron@it-gutu.co.il';

-- Test 2: Test the get_user_effective_limits function directly
SELECT 
    '🧪 TEST 2: EFFECTIVE LIMITS FUNCTION' as test_name,
    limits.*
FROM customers c,
LATERAL get_user_effective_limits(c.user_id) AS limits
WHERE c.email = 'miron@it-gutu.co.il';

-- Test 3: Simulate the exact check that AddChannelForm does
SELECT 
    '🧪 TEST 3: ADD CHANNEL FORM SIMULATION' as test_name,
    c.email,
    c.plan,
    (SELECT COUNT(*) FROM youtube_channels yc WHERE yc.user_id = c.user_id) as current_channels,
    bp.max_channels as plan_limit,
    CASE 
        WHEN (SELECT COUNT(*) FROM youtube_channels yc WHERE yc.user_id = c.user_id) < bp.max_channels
        THEN '✅ CAN ADD CHANNEL'
        ELSE '❌ CANNOT ADD CHANNEL'
    END as add_channel_result
FROM customers c
LEFT JOIN billing_plans bp ON c.plan_id = bp.id
WHERE c.email = 'miron@it-gutu.co.il';

-- Test 4: Check if there are any conflicting overrides
SELECT 
    '🧪 TEST 4: CHECK FOR CONFLICTING OVERRIDES' as test_name,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM user_plan_overrides upo 
            JOIN customers c ON upo.user_id = c.user_id 
            WHERE c.email = 'miron@it-gutu.co.il'
        )
        THEN '❌ OVERRIDES EXIST - MAY CAUSE ISSUES'
        ELSE '✅ NO OVERRIDES - CLEAN'
    END as override_status;

-- Test 5: Verify the billing plan is active and unlimited
SELECT 
    '🧪 TEST 5: BILLING PLAN VERIFICATION' as test_name,
    bp.name,
    bp.active,
    bp.max_channels,
    bp.max_articles_per_month,
    CASE 
        WHEN bp.max_channels >= 999999 AND bp.active = true
        THEN '✅ UNLIMITED PLAN ACTIVE'
        ELSE '❌ PLAN NOT UNLIMITED OR INACTIVE'
    END as plan_status
FROM customers c
LEFT JOIN billing_plans bp ON c.plan_id = bp.id
WHERE c.email = 'miron@it-gutu.co.il';
