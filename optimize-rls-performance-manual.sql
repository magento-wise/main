-- Manual RLS Performance Optimization Script
-- Run this in Supabase Dashboard SQL Editor to fix auth_rls_initplan warnings
-- This script optimizes RLS policies by wrapping auth function calls in subqueries

-- 1. Fix rotation_config table
DROP POLICY IF EXISTS "Admin can manage rotation config" ON rotation_config;
CREATE POLICY "Admin can manage rotation config" ON rotation_config
    FOR ALL USING ((select auth.uid()) IN (SELECT owner_user_id FROM owner_config));

-- 2. Fix youtube_channels table - multiple policies
DROP POLICY IF EXISTS "Users can view their own channels" ON youtube_channels;
CREATE POLICY "Users can view their own channels" ON youtube_channels
    FOR SELECT USING (customer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can insert their own channels" ON youtube_channels;
CREATE POLICY "Users can insert their own channels" ON youtube_channels
    FOR INSERT WITH CHECK (customer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can update their own channels" ON youtube_channels;
CREATE POLICY "Users can update their own channels" ON youtube_channels
    FOR UPDATE USING (customer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can delete their own channels" ON youtube_channels;
CREATE POLICY "Users can delete their own channels" ON youtube_channels
    FOR DELETE USING (customer_id = (select auth.uid()));

-- Remove duplicate policies
DROP POLICY IF EXISTS "Users can view their own youtube channels" ON youtube_channels;
DROP POLICY IF EXISTS "Users can create their own youtube channels" ON youtube_channels;
DROP POLICY IF EXISTS "Users can update their own youtube channels" ON youtube_channels;
DROP POLICY IF EXISTS "Users can delete their own youtube channels" ON youtube_channels;

-- 3. Fix api_key_rotation_log table
DROP POLICY IF EXISTS "Admin can view rotation logs" ON api_key_rotation_log;
CREATE POLICY "Admin can view rotation logs" ON api_key_rotation_log
    FOR SELECT USING ((select auth.uid()) IN (SELECT owner_user_id FROM owner_config));

-- 4. Fix global_scripts table
DROP POLICY IF EXISTS "Only owners can manage global scripts" ON global_scripts;
CREATE POLICY "Only owners can manage global scripts" ON global_scripts
    FOR ALL USING ((select auth.uid()) IN (SELECT owner_user_id FROM owner_config));

-- 5. Fix content_queue table
DROP POLICY IF EXISTS "Owner can manage all content" ON content_queue;
CREATE POLICY "Owner can manage all content" ON content_queue
    FOR ALL USING ((select auth.uid()) IN (SELECT owner_user_id FROM owner_config));

-- 6. Fix system_logs table
DROP POLICY IF EXISTS "Owner can view all logs" ON system_logs;
CREATE POLICY "Owner can view all logs" ON system_logs
    FOR SELECT USING ((select auth.uid()) IN (SELECT owner_user_id FROM owner_config));

-- 7. Fix owner_config table
DROP POLICY IF EXISTS "Owner can manage own config" ON owner_config;
CREATE POLICY "Owner can manage own config" ON owner_config
    FOR ALL USING (owner_user_id = (select auth.uid()));

-- 8. Fix seo_keywords table
DROP POLICY IF EXISTS "Users can view their own SEO keywords" ON seo_keywords;
CREATE POLICY "Users can view their own SEO keywords" ON seo_keywords
    FOR SELECT USING (customer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can create their own SEO keywords" ON seo_keywords;
CREATE POLICY "Users can create their own SEO keywords" ON seo_keywords
    FOR INSERT WITH CHECK (customer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can update their own SEO keywords" ON seo_keywords;
CREATE POLICY "Users can update their own SEO keywords" ON seo_keywords
    FOR UPDATE USING (customer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can delete their own SEO keywords" ON seo_keywords;
CREATE POLICY "Users can delete their own SEO keywords" ON seo_keywords
    FOR DELETE USING (customer_id = (select auth.uid()));

-- 9. Fix support_tickets table
DROP POLICY IF EXISTS "Customers can view their own tickets" ON support_tickets;
CREATE POLICY "Customers can view their own tickets" ON support_tickets
    FOR SELECT USING (customer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Customers can create their own tickets" ON support_tickets;
CREATE POLICY "Customers can create their own tickets" ON support_tickets
    FOR INSERT WITH CHECK (customer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Admins can view all tickets" ON support_tickets;
CREATE POLICY "Admins can view all tickets" ON support_tickets
    FOR SELECT USING ((select auth.uid()) IN (SELECT owner_user_id FROM owner_config));

DROP POLICY IF EXISTS "Admins can update all tickets" ON support_tickets;
CREATE POLICY "Admins can update all tickets" ON support_tickets
    FOR UPDATE USING ((select auth.uid()) IN (SELECT owner_user_id FROM owner_config));

-- Remove duplicate policies
DROP POLICY IF EXISTS "Users can create support tickets" ON support_tickets;
DROP POLICY IF EXISTS "Users can view their own support tickets" ON support_tickets;
DROP POLICY IF EXISTS "Users can update their own support tickets" ON support_tickets;

-- 10. Fix audit_log table
DROP POLICY IF EXISTS "Only authenticated users can view audit logs" ON audit_log;
CREATE POLICY "Only authenticated users can view audit logs" ON audit_log
    FOR SELECT USING ((select auth.uid()) IS NOT NULL);

-- 11. Fix websites table
DROP POLICY IF EXISTS "Users can view their own websites" ON websites;
CREATE POLICY "Users can view their own websites" ON websites
    FOR SELECT USING (customer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can insert their own websites" ON websites;
CREATE POLICY "Users can insert their own websites" ON websites
    FOR INSERT WITH CHECK (customer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can update their own websites" ON websites;
CREATE POLICY "Users can update their own websites" ON websites
    FOR UPDATE USING (customer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can delete their own websites" ON websites;
CREATE POLICY "Users can delete their own websites" ON websites
    FOR DELETE USING (customer_id = (select auth.uid()));

-- 12. Fix platform_connections table
DROP POLICY IF EXISTS "Users can view their own platform connections" ON platform_connections;
CREATE POLICY "Users can view their own platform connections" ON platform_connections
    FOR SELECT USING (customer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can insert their own platform connections" ON platform_connections;
CREATE POLICY "Users can insert their own platform connections" ON platform_connections
    FOR INSERT WITH CHECK (customer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can update their own platform connections" ON platform_connections;
CREATE POLICY "Users can update their own platform connections" ON platform_connections
    FOR UPDATE USING (customer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can delete their own platform connections" ON platform_connections;
CREATE POLICY "Users can delete their own platform connections" ON platform_connections
    FOR DELETE USING (customer_id = (select auth.uid()));

-- 13. Fix reviews table
DROP POLICY IF EXISTS "Users can view their own reviews" ON reviews;
CREATE POLICY "Users can view their own reviews" ON reviews
    FOR SELECT USING (customer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can insert their own reviews" ON reviews;
CREATE POLICY "Users can insert their own reviews" ON reviews
    FOR INSERT WITH CHECK (customer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can update their own reviews" ON reviews;
CREATE POLICY "Users can update their own reviews" ON reviews
    FOR UPDATE USING (customer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can delete their own reviews" ON reviews;
CREATE POLICY "Users can delete their own reviews" ON reviews
    FOR DELETE USING (customer_id = (select auth.uid()));

-- 14. Fix developer_accounts table
DROP POLICY IF EXISTS "Owner can view all developer accounts" ON developer_accounts;
CREATE POLICY "Owner can view all developer accounts" ON developer_accounts
    FOR SELECT USING ((select auth.uid()) IN (SELECT owner_user_id FROM owner_config));

DROP POLICY IF EXISTS "Owner can insert developer accounts" ON developer_accounts;
CREATE POLICY "Owner can insert developer accounts" ON developer_accounts
    FOR INSERT WITH CHECK ((select auth.uid()) IN (SELECT owner_user_id FROM owner_config));

-- 15. Fix transactions table
DROP POLICY IF EXISTS "Allow users to insert their own transactions" ON transactions;
CREATE POLICY "Allow users to insert their own transactions" ON transactions
    FOR INSERT WITH CHECK (customer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Allow users to select their own transactions" ON transactions;
CREATE POLICY "Allow users to select their own transactions" ON transactions
    FOR SELECT USING (customer_id = (select auth.uid()));

-- 16. Fix user_banner_settings table
DROP POLICY IF EXISTS "Users can view their own banner settings" ON user_banner_settings;
CREATE POLICY "Users can view their own banner settings" ON user_banner_settings
    FOR SELECT USING (customer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can insert their own banner settings" ON user_banner_settings;
CREATE POLICY "Users can insert their own banner settings" ON user_banner_settings
    FOR INSERT WITH CHECK (customer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can update their own banner settings" ON user_banner_settings;
CREATE POLICY "Users can update their own banner settings" ON user_banner_settings
    FOR UPDATE USING (customer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can delete their own banner settings" ON user_banner_settings;
CREATE POLICY "Users can delete their own banner settings" ON user_banner_settings
    FOR DELETE USING (customer_id = (select auth.uid()));

-- Add audit log entry
INSERT INTO audit_log (action, table_name, user_id, details)
VALUES (
    'RLS_PERFORMANCE_OPTIMIZATION',
    'multiple_tables',
    (SELECT owner_user_id FROM owner_config LIMIT 1),
    '{"description": "Optimized RLS policies for performance by wrapping auth function calls in subqueries", "tables_affected": ["rotation_config", "youtube_channels", "api_key_rotation_log", "global_scripts", "content_queue", "system_logs", "owner_config", "seo_keywords", "support_tickets", "audit_log", "websites", "platform_connections", "reviews", "developer_accounts", "transactions", "user_banner_settings"], "warnings_fixed": "auth_rls_initplan"}'
);

-- Verification query to check if policies were updated
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename IN (
    'rotation_config', 'youtube_channels', 'api_key_rotation_log', 
    'global_scripts', 'content_queue', 'system_logs', 'owner_config',
    'seo_keywords', 'support_tickets', 'audit_log', 'websites',
    'platform_connections', 'reviews', 'developer_accounts', 
    'transactions', 'user_banner_settings'
)
ORDER BY tablename, policyname; 