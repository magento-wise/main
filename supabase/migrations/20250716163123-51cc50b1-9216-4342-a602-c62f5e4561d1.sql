-- First, drop the existing foreign key constraint
ALTER TABLE public.audit_log DROP CONSTRAINT IF EXISTS audit_log_user_id_fkey;

-- Recreate the foreign key constraint with SET NULL on delete
-- This preserves audit logs but removes the user reference when a user is deleted
ALTER TABLE public.audit_log 
ADD CONSTRAINT audit_log_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES auth.users(id) 
ON DELETE SET NULL;