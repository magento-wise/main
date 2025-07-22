-- CRITICAL SECURITY FIX: Remove dangerous API key access policies
-- These policies currently allow ANY user to access ALL API keys!

-- Fix user_api_keys table - remove dangerous "System can manage all API keys" policy
DROP POLICY IF EXISTS "System can manage all API keys" ON user_api_keys;

-- Fix youtube_api_keys table - remove dangerous "Service role can manage API keys" policy  
DROP POLICY IF EXISTS "Service role can manage API keys" ON youtube_api_keys;

-- Ensure only owner can manage API keys across all API key tables
DROP POLICY IF EXISTS "Owner can manage all API keys" ON user_api_keys;

-- Create secure owner-only policies for user_api_keys
CREATE POLICY "Owner can manage all user API keys" ON user_api_keys
FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM owner_config 
    WHERE owner_user_id = auth.uid()
  )
);

-- Create secure owner-only policies for youtube_api_keys
CREATE POLICY "Owner can manage YouTube API keys" ON youtube_api_keys
FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM owner_config 
    WHERE owner_user_id = auth.uid()
  )
);

-- Ensure platform_api_keys is also properly secured (it looks okay but let's verify)
DROP POLICY IF EXISTS "Anyone can access platform API keys" ON platform_api_keys;

-- Regular users should NOT have any access to API keys except their own user-specific ones
-- Keep the existing user-specific policies for user_api_keys (they can manage their own)
-- But remove any system-wide access