-- Fix user language setting for yacov@ygl.co.il
-- This will ensure the user's language is set to Hebrew

-- First, let's check the current language setting
SELECT 
  id, 
  email, 
  strategy_settings->>'language' as current_language,
  strategy_settings
FROM customers 
WHERE email = 'yacov@ygl.co.il';

-- Update the language setting to Hebrew
UPDATE customers 
SET 
  strategy_settings = jsonb_set(
    COALESCE(strategy_settings, '{}'::jsonb),
    '{language}',
    '"hebrew"'
  ),
  updated_at = NOW()
WHERE email = 'yacov@ygl.co.il';

-- Verify the update
SELECT 
  id, 
  email, 
  strategy_settings->>'language' as updated_language,
  updated_at
FROM customers 
WHERE email = 'yacov@ygl.co.il'; 