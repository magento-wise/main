# Complete System Restoration Instructions

## Overview
We need to restore the entire system to yesterday's state using the PostgreSQL dump you provided.

## Step 1: Database Restoration

### Option A: Using Supabase Dashboard (Recommended)
1. Go to your Supabase Dashboard
2. Navigate to **Settings** → **Database**
3. Click **Reset Database**
4. Choose **"Reset to a previous point in time"**
5. Select yesterday's backup point
6. Confirm the reset

### Option B: Using PostgreSQL Dump File
1. Go to Supabase Dashboard → **SQL Editor**
2. Copy the entire PostgreSQL dump content you provided
3. Paste it into the SQL Editor
4. Click **Run** to execute the complete dump

## Step 2: Verify Restoration
After the restoration, run this verification script in the SQL Editor:

```sql
-- Check if yacov@ygl.co.il exists
SELECT 
    'yacov@ygl.co.il status' as check_type,
    CASE 
        WHEN EXISTS (SELECT 1 FROM auth.users WHERE email = 'yacov@ygl.co.il') 
        THEN 'EXISTS in auth.users'
        ELSE 'MISSING from auth.users'
    END as status;

-- Check key tables
SELECT 
    'Key tables check' as check_type,
    table_name,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = t.table_name)
        THEN 'EXISTS'
        ELSE 'MISSING'
    END as status
FROM (VALUES 
    ('customers'),
    ('youtube_channels'),
    ('articles'),
    ('system_config'),
    ('owner_config')
) AS t(table_name);
```

## Step 3: Test Login
1. Try logging in with `yacov@ygl.co.il` and your password
2. If that doesn't work, try Google Auth
3. Check if you can access the admin/developer tools

## Step 4: If yacov@ygl.co.il is Missing
If the restoration didn't include your user account:

1. Go to Supabase Dashboard → **Authentication** → **Users**
2. Click **"Add User"**
3. Email: `yacov@ygl.co.il`
4. Set a password
5. Check "Email Confirmed"
6. Click **"Create User"**

Then run this script to link the user:

```sql
-- Link yacov@ygl.co.il to customer and owner tables
DO $$
DECLARE
    yacov_user_id UUID;
BEGIN
    SELECT id INTO yacov_user_id
    FROM auth.users
    WHERE email = 'yacov@ygl.co.il';
    
    IF yacov_user_id IS NOT NULL THEN
        -- Create customer record
        INSERT INTO customers (user_id, email, created_at, updated_at)
        VALUES (yacov_user_id, 'yacov@ygl.co.il', NOW(), NOW())
        ON CONFLICT (email) DO NOTHING;
        
        -- Create owner access
        INSERT INTO owner_config (owner_user_id, created_at, updated_at)
        VALUES (yacov_user_id, NOW(), NOW())
        ON CONFLICT (owner_user_id) DO NOTHING;
        
        RAISE NOTICE 'User linked successfully';
    ELSE
        RAISE NOTICE 'User not found - please create manually first';
    END IF;
END $$;
```

## Step 5: Verify Everything Works
1. Check if you can access all pages
2. Verify YouTube channels are visible
3. Test the cron dashboard
4. Check if article generation works

## What This Will Restore
- All user accounts and authentication
- All YouTube channels and their data
- All articles and content
- System configuration and settings
- Owner access and permissions
- All cron jobs and scheduled tasks

## After Restoration
Once everything is restored, we can:
1. Update the sidebar with the correct task name
2. Fix any remaining issues
3. Continue with normal development

Let me know once you've completed the restoration and I'll help verify everything is working correctly!
