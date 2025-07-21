-- Enable realtime for tables that need it (skip ones already configured)
DO $$
BEGIN
    -- Set REPLICA IDENTITY FULL for tables not already configured
    IF NOT EXISTS (
        SELECT 1 FROM pg_class c 
        JOIN pg_namespace n ON n.oid = c.relnamespace 
        WHERE n.nspname = 'public' AND c.relname = 'article_previews' 
        AND c.relreplident = 'f'
    ) THEN
        ALTER TABLE article_previews REPLICA IDENTITY FULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_class c 
        JOIN pg_namespace n ON n.oid = c.relnamespace 
        WHERE n.nspname = 'public' AND c.relname = 'article_banners' 
        AND c.relreplident = 'f'
    ) THEN
        ALTER TABLE article_banners REPLICA IDENTITY FULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_class c 
        JOIN pg_namespace n ON n.oid = c.relnamespace 
        WHERE n.nspname = 'public' AND c.relname = 'notifications' 
        AND c.relreplident = 'f'
    ) THEN
        ALTER TABLE notifications REPLICA IDENTITY FULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_class c 
        JOIN pg_namespace n ON n.oid = c.relnamespace 
        WHERE n.nspname = 'public' AND c.relname = 'processing_events' 
        AND c.relreplident = 'f'
    ) THEN
        ALTER TABLE processing_events REPLICA IDENTITY FULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_class c 
        JOIN pg_namespace n ON n.oid = c.relnamespace 
        WHERE n.nspname = 'public' AND c.relname = 'abuse_logs' 
        AND c.relreplident = 'f'
    ) THEN
        ALTER TABLE abuse_logs REPLICA IDENTITY FULL;
    END IF;
END $$;

-- Add tables to realtime publication (skip if already added)
DO $$
BEGIN
    -- Add tables to publication if not already there
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' 
        AND schemaname = 'public' 
        AND tablename = 'article_previews'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE article_previews;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' 
        AND schemaname = 'public' 
        AND tablename = 'article_banners'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE article_banners;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' 
        AND schemaname = 'public' 
        AND tablename = 'notifications'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' 
        AND schemaname = 'public' 
        AND tablename = 'processing_events'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE processing_events;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' 
        AND schemaname = 'public' 
        AND tablename = 'abuse_logs'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE abuse_logs;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' 
        AND schemaname = 'public' 
        AND tablename = 'content_queue'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE content_queue;
    END IF;
END $$;