-- Enable realtime for tables used in workflow updates
ALTER TABLE public.article_previews REPLICA IDENTITY FULL;
ALTER TABLE public.articles REPLICA IDENTITY FULL;
ALTER TABLE public.processing_events REPLICA IDENTITY FULL;
ALTER TABLE public.publishing_queue REPLICA IDENTITY FULL;

-- Add tables to realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.article_previews;
ALTER PUBLICATION supabase_realtime ADD TABLE public.articles;
ALTER PUBLICATION supabase_realtime ADD TABLE public.processing_events;
ALTER PUBLICATION supabase_realtime ADD TABLE public.publishing_queue;