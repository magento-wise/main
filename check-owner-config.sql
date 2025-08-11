-- Check if owner_config table exists
SELECT table_name FROM information_schema.tables WHERE table_name = 'owner_config';

-- Check current owner configuration
SELECT * FROM owner_config LIMIT 5;

-- Check current user
SELECT id, email FROM auth.users WHERE email = 'yacov@ygl.co.il';

-- Create owner_config table if it doesn't exist
CREATE TABLE IF NOT EXISTS owner_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    owner_email TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add owner configuration for yacov@ygl.co.il
INSERT INTO owner_config (owner_user_id, owner_email)
SELECT 
    u.id,
    u.email
FROM auth.users u
WHERE u.email = 'yacov@ygl.co.il'
AND NOT EXISTS (
    SELECT 1 FROM owner_config oc WHERE oc.owner_user_id = u.id
);

-- Verify owner configuration
SELECT 
    oc.id,
    oc.owner_user_id,
    oc.owner_email,
    oc.created_at,
    u.email as user_email
FROM owner_config oc
JOIN auth.users u ON oc.owner_user_id = u.id;
