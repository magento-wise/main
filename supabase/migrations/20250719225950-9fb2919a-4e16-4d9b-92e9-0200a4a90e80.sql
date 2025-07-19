-- Enable realtime for tables used in workflow updates
ALTER TABLE public.article_previews REPLICA IDENTITY FULL;
ALTER TABLE public.articles REPLICA IDENTITY FULL;
ALTER TABLE public.publishing_queue REPLICA IDENTITY FULL;

-- Add tables to realtime publication (only if not already added)
DO $$
BEGIN
    -- Check and add article_previews if not already in publication
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' 
        AND tablename = 'article_previews'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.article_previews;
    END IF;
    
    -- Check and add articles if not already in publication
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' 
        AND tablename = 'articles'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.articles;
    END IF;
    
    -- Check and add publishing_queue if not already in publication
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' 
        AND tablename = 'publishing_queue'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.publishing_queue;
    END IF;
END $$;