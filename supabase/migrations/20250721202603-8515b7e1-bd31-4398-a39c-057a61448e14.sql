-- Add current user as owner (replace 'YOUR_USER_ID_HERE' with your actual user ID)
-- First check current authenticated users to get the right ID
-- You'll need to provide your user ID for this to work

-- Example: INSERT INTO owner_config (owner_user_id, system_status) VALUES ('your-user-id-here', 'active');

-- To find your user ID, you can check the auth.users table or look in your browser's developer tools
-- when logged in, or check the console logs when the SecurityGuard runs

SELECT 'Please provide your current user ID to grant owner access' as instruction;