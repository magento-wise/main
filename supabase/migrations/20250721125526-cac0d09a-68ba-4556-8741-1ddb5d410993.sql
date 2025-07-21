-- Enable realtime for tables that are being subscribed to
ALTER TABLE articles REPLICA IDENTITY FULL;
ALTER TABLE article_previews REPLICA IDENTITY FULL;
ALTER TABLE article_banners REPLICA IDENTITY FULL;
ALTER TABLE customers REPLICA IDENTITY FULL;
ALTER TABLE profiles REPLICA IDENTITY FULL;
ALTER TABLE publishing_queue REPLICA IDENTITY FULL;
ALTER TABLE content_queue REPLICA IDENTITY FULL;
ALTER TABLE notifications REPLICA IDENTITY FULL;
ALTER TABLE processing_events REPLICA IDENTITY FULL;
ALTER TABLE abuse_logs REPLICA IDENTITY FULL;

-- Add tables to the realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE articles;
ALTER PUBLICATION supabase_realtime ADD TABLE article_previews;
ALTER PUBLICATION supabase_realtime ADD TABLE article_banners;
ALTER PUBLICATION supabase_realtime ADD TABLE customers;
ALTER PUBLICATION supabase_realtime ADD TABLE profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE publishing_queue;
ALTER PUBLICATION supabase_realtime ADD TABLE content_queue;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE processing_events;
ALTER PUBLICATION supabase_realtime ADD TABLE abuse_logs;