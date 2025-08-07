-- Fix user_prompt_overrides table to work with both user_id and customer_id during transition
-- Run this in your Supabase SQL Editor

-- Step 1: Check current table structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'user_prompt_overrides' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Step 2: Make customer_id nullable if it exists and is required
DO $$ 
BEGIN
    -- Check if customer_id column exists and is NOT NULL
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_prompt_overrides' 
        AND column_name = 'customer_id' 
        AND is_nullable = 'NO'
        AND table_schema = 'public'
    ) THEN
        -- Make customer_id nullable
        ALTER TABLE public.user_prompt_overrides 
        ALTER COLUMN customer_id DROP NOT NULL;
        
        RAISE NOTICE 'Made customer_id nullable in user_prompt_overrides table';
    END IF;
END $$;

-- Step 3: Ensure user_id column exists and is properly set up
DO $$
BEGIN
    -- Add user_id column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_prompt_overrides' 
        AND column_name = 'user_id'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.user_prompt_overrides 
        ADD COLUMN user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
        
        RAISE NOTICE 'Added user_id column to user_prompt_overrides table';
    END IF;
END $$;

-- Step 4: Populate user_id from customer_id where missing
UPDATE public.user_prompt_overrides 
SET user_id = (
    SELECT c.user_id 
    FROM public.customers c 
    WHERE c.id = user_prompt_overrides.customer_id
    LIMIT 1
)
WHERE user_id IS NULL 
AND customer_id IS NOT NULL;

-- Step 5: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_prompt_overrides_user_id 
ON public.user_prompt_overrides(user_id);

CREATE INDEX IF NOT EXISTS idx_user_prompt_overrides_customer_id 
ON public.user_prompt_overrides(customer_id);

-- Step 6: Update RLS policies to work with user_id
DROP POLICY IF EXISTS "Users can view their own prompt overrides" ON public.user_prompt_overrides;
DROP POLICY IF EXISTS "Users can create their own prompt overrides" ON public.user_prompt_overrides;
DROP POLICY IF EXISTS "Users can update their own prompt overrides" ON public.user_prompt_overrides;
DROP POLICY IF EXISTS "Users can delete their own prompt overrides" ON public.user_prompt_overrides;

CREATE POLICY "Users can view their own prompt overrides" 
ON public.user_prompt_overrides FOR SELECT 
USING (user_id = auth.uid());

CREATE POLICY "Users can create their own prompt overrides" 
ON public.user_prompt_overrides FOR INSERT 
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own prompt overrides" 
ON public.user_prompt_overrides FOR UPDATE 
USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own prompt overrides" 
ON public.user_prompt_overrides FOR DELETE 
USING (user_id = auth.uid());

-- Step 7: Show final table structure
SELECT 
    'user_prompt_overrides table structure after fix:' as info,
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_prompt_overrides' 
AND table_schema = 'public'
ORDER BY ordinal_position;