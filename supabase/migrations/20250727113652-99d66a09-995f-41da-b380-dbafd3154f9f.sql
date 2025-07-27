-- Migrate all articles from deprecated 'awaiting_banner_approval' to 'awaiting_final_approval'
UPDATE articles 
SET workflow_stage = 'awaiting_final_approval'
WHERE workflow_stage = 'awaiting_banner_approval';

-- Add a log entry for this migration
INSERT INTO audit_log (
  action,
  table_name,
  new_values,
  user_id
) VALUES (
  'migrate_workflow_stage',
  'articles',
  jsonb_build_object(
    'migration_type', 'awaiting_banner_approval_to_awaiting_final_approval',
    'migration_date', NOW(),
    'description', 'Migrated deprecated awaiting_banner_approval stage to awaiting_final_approval'
  ),
  auth.uid()
);