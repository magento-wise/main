-- Check Customers Table Structure
-- This script checks what columns actually exist in the customers table

-- Step 1: Check what columns exist in customers table
SELECT 
    'CUSTOMERS TABLE COLUMNS' as step,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'customers'
ORDER BY ordinal_position;

-- Step 2: Show sample data from customers table
SELECT 
    'CUSTOMERS SAMPLE DATA' as step,
    *
FROM public.customers 
LIMIT 3;

-- Step 3: Check what users we have
SELECT 
    'AUTH USERS' as step,
    id,
    email,
    created_at
FROM auth.users 
ORDER BY email;
