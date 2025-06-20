
-- Migration to transfer important data from clients to customers table
-- This will update existing customers with data from clients where email matches

UPDATE customers 
SET 
  full_name = COALESCE(customers.full_name, clients.name),
  wordpress_url = COALESCE(customers.wordpress_url, clients.wordpress_url),
  wordpress_username = COALESCE(customers.wordpress_username, clients.wordpress_username),
  strategy_settings = COALESCE(
    customers.strategy_settings, 
    jsonb_build_object(
      'plan_tier', clients.plan_tier,
      'monthly_article_limit', clients.monthly_article_limit,
      'tone', clients.tone,
      'language_level', clients.language_level,
      'content_length', clients.content_length,
      'posting_schedule_cron', clients.posting_schedule_cron,
      'cta_link', clients.cta_link,
      'cta_text', clients.cta_text,
      'disallowed_topics', clients.disallowed_topics,
      'automation_flow_id', clients.automation_flow_id,
      'webhook_url', clients.webhook_url,
      'flow_status', clients.flow_status,
      'status', clients.status
    )
  )
FROM clients 
WHERE customers.email = clients.email;

-- Insert any clients that don't exist in customers table
-- Note: This requires a user_id, so we'll create a placeholder UUID for now
-- You may need to manually link these to actual auth users later
INSERT INTO customers (
  user_id,
  email,
  full_name,
  wordpress_url,
  wordpress_username,
  strategy_settings,
  created_at,
  updated_at
)
SELECT 
  gen_random_uuid(), -- Placeholder UUID - you'll need to link to real users
  clients.email,
  clients.name,
  clients.wordpress_url,
  clients.wordpress_username,
  jsonb_build_object(
    'plan_tier', clients.plan_tier,
    'monthly_article_limit', clients.monthly_article_limit,
    'tone', clients.tone,
    'language_level', clients.language_level,
    'content_length', clients.content_length,
    'posting_schedule_cron', clients.posting_schedule_cron,
    'cta_link', clients.cta_link,
    'cta_text', clients.cta_text,
    'disallowed_topics', clients.disallowed_topics,
    'automation_flow_id', clients.automation_flow_id,
    'webhook_url', clients.webhook_url,
    'flow_status', clients.flow_status,
    'status', clients.status
  ),
  clients.created_at,
  clients.updated_at
FROM clients
WHERE NOT EXISTS (
  SELECT 1 FROM customers WHERE customers.email = clients.email
);

-- Create a backup view of important client data for reference
CREATE OR REPLACE VIEW clients_backup_data AS
SELECT 
  id,
  name,
  email,
  plan_tier,
  monthly_article_limit,
  tone,
  language_level,
  content_length,
  status,
  flow_status,
  created_at,
  updated_at
FROM clients;
