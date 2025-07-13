-- First, let's check what foreign key constraints exist on audit_log
SELECT 
    conname AS constraint_name,
    confrelid::regclass AS foreign_table,
    conrelid::regclass AS table_name,
    a.attname AS column_name,
    af.attname AS foreign_column_name
FROM pg_constraint c
JOIN pg_attribute a ON a.attnum = ANY(c.conkey) AND a.attrelid = c.conrelid
JOIN pg_attribute af ON af.attnum = ANY(c.confkey) AND af.attrelid = c.confrelid
WHERE contype = 'f' AND conrelid = 'audit_log'::regclass;

-- Also check if there are any audit_log records that might be blocking deletion
SELECT COUNT(*) as audit_log_count FROM audit_log;