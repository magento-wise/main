-- Add developer bypass policies for yacov@ygl.co.il
-- User ID: 65517b9b-945c-4a94-8f99-e6bc2f57f511

-- Developer bypass for abuse_logs
DROP POLICY IF EXISTS "Developer bypass for abuse_logs" ON public.abuse_logs;
CREATE POLICY "Developer bypass for abuse_logs" ON public.abuse_logs
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for admin_action_logs
DROP POLICY IF EXISTS "Developer bypass for admin_action_logs" ON public.admin_action_logs;
CREATE POLICY "Developer bypass for admin_action_logs" ON public.admin_action_logs
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for agent_hooks
DROP POLICY IF EXISTS "Developer bypass for agent_hooks" ON public.agent_hooks;
CREATE POLICY "Developer bypass for agent_hooks" ON public.agent_hooks
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for ai_service_pricing
DROP POLICY IF EXISTS "Developer bypass for ai_service_pricing" ON public.ai_service_pricing;
CREATE POLICY "Developer bypass for ai_service_pricing" ON public.ai_service_pricing
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for ai_service_usage
DROP POLICY IF EXISTS "Developer bypass for ai_service_usage" ON public.ai_service_usage;
CREATE POLICY "Developer bypass for ai_service_usage" ON public.ai_service_usage
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for ai_tools_sync_log
DROP POLICY IF EXISTS "Developer bypass for ai_tools_sync_log" ON public.ai_tools_sync_log;
CREATE POLICY "Developer bypass for ai_tools_sync_log" ON public.ai_tools_sync_log
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for api_key_rotation_log
DROP POLICY IF EXISTS "Developer bypass for api_key_rotation_log" ON public.api_key_rotation_log;
CREATE POLICY "Developer bypass for api_key_rotation_log" ON public.api_key_rotation_log
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for api_key_validations
DROP POLICY IF EXISTS "Developer bypass for api_key_validations" ON public.api_key_validations;
CREATE POLICY "Developer bypass for api_key_validations" ON public.api_key_validations
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for article_banners
DROP POLICY IF EXISTS "Developer bypass for article_banners" ON public.article_banners;
CREATE POLICY "Developer bypass for article_banners" ON public.article_banners
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for article_previews
DROP POLICY IF EXISTS "Developer bypass for article_previews" ON public.article_previews;
CREATE POLICY "Developer bypass for article_previews" ON public.article_previews
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for articles
DROP POLICY IF EXISTS "Developer bypass for articles" ON public.articles;
CREATE POLICY "Developer bypass for articles" ON public.articles
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for audit_log
DROP POLICY IF EXISTS "Developer bypass for audit_log" ON public.audit_log;
CREATE POLICY "Developer bypass for audit_log" ON public.audit_log
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for backups
DROP POLICY IF EXISTS "Developer bypass for backups" ON public.backups;
CREATE POLICY "Developer bypass for backups" ON public.backups
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for banner_analytics
DROP POLICY IF EXISTS "Developer bypass for banner_analytics" ON public.banner_analytics;
CREATE POLICY "Developer bypass for banner_analytics" ON public.banner_analytics
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for banner_generation_prompts
DROP POLICY IF EXISTS "Developer bypass for banner_generation_prompts" ON public.banner_generation_prompts;
CREATE POLICY "Developer bypass for banner_generation_prompts" ON public.banner_generation_prompts
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for banner_test_results
DROP POLICY IF EXISTS "Developer bypass for banner_test_results" ON public.banner_test_results;
CREATE POLICY "Developer bypass for banner_test_results" ON public.banner_test_results
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for billing_plans
DROP POLICY IF EXISTS "Developer bypass for billing_plans" ON public.billing_plans;
CREATE POLICY "Developer bypass for billing_plans" ON public.billing_plans
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for channel_preferences
DROP POLICY IF EXISTS "Developer bypass for channel_preferences" ON public.channel_preferences;
CREATE POLICY "Developer bypass for channel_preferences" ON public.channel_preferences
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for content_queue
DROP POLICY IF EXISTS "Developer bypass for content_queue" ON public.content_queue;
CREATE POLICY "Developer bypass for content_queue" ON public.content_queue
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for customers
DROP POLICY IF EXISTS "Developer bypass for customers" ON public.customers;
CREATE POLICY "Developer bypass for customers" ON public.customers
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for daily_banner_previews
DROP POLICY IF EXISTS "Developer bypass for daily_banner_previews" ON public.daily_banner_previews;
CREATE POLICY "Developer bypass for daily_banner_previews" ON public.daily_banner_previews
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for developer_accounts
DROP POLICY IF EXISTS "Developer bypass for developer_accounts" ON public.developer_accounts;
CREATE POLICY "Developer bypass for developer_accounts" ON public.developer_accounts
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for domain_ownership
DROP POLICY IF EXISTS "Developer bypass for domain_ownership" ON public.domain_ownership;
CREATE POLICY "Developer bypass for domain_ownership" ON public.domain_ownership
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for email_activity_log
DROP POLICY IF EXISTS "Developer bypass for email_activity_log" ON public.email_activity_log;
CREATE POLICY "Developer bypass for email_activity_log" ON public.email_activity_log
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for email_configuration
DROP POLICY IF EXISTS "Developer bypass for email_configuration" ON public.email_configuration;
CREATE POLICY "Developer bypass for email_configuration" ON public.email_configuration
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for email_statistics
DROP POLICY IF EXISTS "Developer bypass for email_statistics" ON public.email_statistics;
CREATE POLICY "Developer bypass for email_statistics" ON public.email_statistics
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for email_templates
DROP POLICY IF EXISTS "Developer bypass for email_templates" ON public.email_templates;
CREATE POLICY "Developer bypass for email_templates" ON public.email_templates
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for external_api_keys
DROP POLICY IF EXISTS "Developer bypass for external_api_keys" ON public.external_api_keys;
CREATE POLICY "Developer bypass for external_api_keys" ON public.external_api_keys
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for global_scripts
DROP POLICY IF EXISTS "Developer bypass for global_scripts" ON public.global_scripts;
CREATE POLICY "Developer bypass for global_scripts" ON public.global_scripts
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for historical_processing_log
DROP POLICY IF EXISTS "Developer bypass for historical_processing_log" ON public.historical_processing_log;
CREATE POLICY "Developer bypass for historical_processing_log" ON public.historical_processing_log
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Developer bypass for rate_limit_log
DROP POLICY IF EXISTS "Developer bypass for rate_limit_log" ON public.rate_limit_log;
CREATE POLICY "Developer bypass for rate_limit_log" ON public.rate_limit_log
FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);