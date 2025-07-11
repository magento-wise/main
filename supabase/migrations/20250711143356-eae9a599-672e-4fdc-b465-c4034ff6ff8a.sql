-- Create a fresh test article preview that's ready for approval with correct user_id
INSERT INTO article_previews (
  user_id, 
  suggested_title, 
  summary, 
  strategic_value, 
  strategic_fit,
  video_id, 
  video_title, 
  channel_name,
  video_duration,
  status
) VALUES (
  '65517b9b-945c-4a94-8f99-e6bc2f57f511',
  'Mastering the Art of Effortless Makeup: A Pro''s Guide - Test 2',
  'This comprehensive guide reveals professional makeup techniques that create stunning looks with minimal effort. Learn time-saving strategies, product recommendations, and step-by-step tutorials for achieving flawless makeup that enhances natural beauty. Perfect for busy professionals who want to look polished without spending hours on their routine.',
  'HIGH - This addresses a major pain point for working professionals who want to look their best but have limited time for elaborate makeup routines.',
  'Excellent strategic fit - makeup and beauty content consistently performs well with professional audiences, especially content focused on efficiency and results.',
  'test-video-456',
  'Professional Makeup Artist Reveals 10-Minute Morning Routine Secrets',
  'Beauty Pro Channel',
  '00:08:45',
  'awaiting_review'
);