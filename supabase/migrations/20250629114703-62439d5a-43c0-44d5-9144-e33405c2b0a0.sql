
-- Clean up duplicate customers with better YouTube channel handling
DO $$
DECLARE
    keeper_id UUID;
    duplicate_ids UUID[];
    dup_id UUID;
BEGIN
    -- For each user_id that has duplicates, keep the most recent customer record
    FOR keeper_id IN (
        SELECT DISTINCT ON (user_id) id
        FROM public.customers 
        WHERE user_id IN (
            SELECT user_id 
            FROM public.customers 
            GROUP BY user_id 
            HAVING COUNT(*) > 1
        )
        ORDER BY user_id, created_at DESC
    ) LOOP
        -- Get all duplicate customer IDs for this user (excluding the keeper)
        SELECT array_agg(id) INTO duplicate_ids
        FROM public.customers 
        WHERE user_id = (SELECT user_id FROM public.customers WHERE id = keeper_id)
        AND id != keeper_id;
        
        -- Handle each duplicate customer individually
        FOREACH dup_id IN ARRAY duplicate_ids LOOP
            -- Update notifications
            UPDATE public.notifications 
            SET customer_id = keeper_id
            WHERE customer_id = dup_id;
            
            -- Update articles
            UPDATE public.articles 
            SET customer_id = keeper_id
            WHERE customer_id = dup_id;
            
            -- Update article_previews
            UPDATE public.article_previews 
            SET customer_id = keeper_id
            WHERE customer_id = dup_id;
            
            -- Update processing_events
            UPDATE public.processing_events 
            SET customer_id = keeper_id
            WHERE customer_id = dup_id;
            
            -- Update seo_keywords
            UPDATE public.seo_keywords 
            SET customer_id = keeper_id
            WHERE customer_id = dup_id;
            
            -- Update article_banners
            UPDATE public.article_banners 
            SET customer_id = keeper_id
            WHERE customer_id = dup_id;
            
            -- Update user_banner_settings
            UPDATE public.user_banner_settings 
            SET customer_id = keeper_id
            WHERE customer_id = dup_id;
            
            -- Handle YouTube channels: delete duplicates instead of updating to avoid constraint violations
            DELETE FROM public.youtube_channels 
            WHERE customer_id = dup_id;
            
        END LOOP;
        
        -- Delete duplicate customer records
        DELETE FROM public.customers 
        WHERE id = ANY(duplicate_ids);
    END LOOP;
END $$;

-- Now safely add the unique constraint
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'customers_user_id_unique'
    ) THEN
        ALTER TABLE public.customers ADD CONSTRAINT customers_user_id_unique UNIQUE (user_id);
    END IF;
END $$;

-- Add missing foreign key constraints safely
DO $$
BEGIN
    -- Articles customer foreign key
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'articles_customer_id_fkey'
    ) THEN
        ALTER TABLE public.articles 
        ADD CONSTRAINT articles_customer_id_fkey 
        FOREIGN KEY (customer_id) REFERENCES public.customers(id) ON DELETE CASCADE;
    END IF;

    -- YouTube channels customer foreign key
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'youtube_channels_customer_id_fkey'
    ) THEN
        ALTER TABLE public.youtube_channels 
        ADD CONSTRAINT youtube_channels_customer_id_fkey 
        FOREIGN KEY (customer_id) REFERENCES public.customers(id) ON DELETE CASCADE;
    END IF;
END $$;

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_articles_customer_id ON public.articles(customer_id);
CREATE INDEX IF NOT EXISTS idx_articles_status ON public.articles(status);
CREATE INDEX IF NOT EXISTS idx_youtube_channels_customer_id ON public.youtube_channels(customer_id);
CREATE INDEX IF NOT EXISTS idx_notifications_customer_id ON public.notifications(customer_id);

-- Enable RLS on key tables (safe to run multiple times)
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.youtube_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Create RLS policies (only if they don't exist)
DO $$
BEGIN
    -- Customer policies
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'customers' AND policyname = 'Users can view their own customer data') THEN
        CREATE POLICY "Users can view their own customer data" ON public.customers
        FOR SELECT USING (auth.uid() = user_id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'customers' AND policyname = 'Users can update their own customer data') THEN
        CREATE POLICY "Users can update their own customer data" ON public.customers
        FOR UPDATE USING (auth.uid() = user_id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'customers' AND policyname = 'Users can insert their own customer data') THEN
        CREATE POLICY "Users can insert their own customer data" ON public.customers
        FOR INSERT WITH CHECK (auth.uid() = user_id);
    END IF;

    -- Article policies
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'articles' AND policyname = 'Users can view their own articles') THEN
        CREATE POLICY "Users can view their own articles" ON public.articles
        FOR SELECT USING (
          EXISTS (
            SELECT 1 FROM public.customers 
            WHERE customers.id = articles.customer_id 
            AND customers.user_id = auth.uid()
          )
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'articles' AND policyname = 'Users can manage their own articles') THEN
        CREATE POLICY "Users can manage their own articles" ON public.articles
        FOR ALL USING (
          EXISTS (
            SELECT 1 FROM public.customers 
            WHERE customers.id = articles.customer_id 
            AND customers.user_id = auth.uid()
          )
        );
    END IF;

    -- YouTube channel policies
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'youtube_channels' AND policyname = 'Users can view their own channels') THEN
        CREATE POLICY "Users can view their own channels" ON public.youtube_channels
        FOR SELECT USING (
          EXISTS (
            SELECT 1 FROM public.customers 
            WHERE customers.id = youtube_channels.customer_id 
            AND customers.user_id = auth.uid()
          )
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'youtube_channels' AND policyname = 'Users can manage their own channels') THEN
        CREATE POLICY "Users can manage their own channels" ON public.youtube_channels
        FOR ALL USING (
          EXISTS (
            SELECT 1 FROM public.customers 
            WHERE customers.id = youtube_channels.customer_id 
            AND customers.user_id = auth.uid()
          )
        );
    END IF;

    -- Notification policies
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'notifications' AND policyname = 'Users can view their own notifications') THEN
        CREATE POLICY "Users can view their own notifications" ON public.notifications
        FOR SELECT USING (auth.uid() = user_id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'notifications' AND policyname = 'Users can update their own notifications') THEN
        CREATE POLICY "Users can update their own notifications" ON public.notifications
        FOR UPDATE USING (auth.uid() = user_id);
    END IF;
END $$;
