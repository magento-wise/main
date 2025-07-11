-- Create test article preview for testing the approval workflow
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
  '4ac70ab2-3646-4aba-9ed8-eedda897641c',
  'Mastering the Art of Effortless Makeup: A Pro''s Guide',
  'This comprehensive guide reveals professional makeup techniques that create stunning looks with minimal effort. Learn time-saving strategies, product recommendations, and step-by-step tutorials for achieving flawless makeup that enhances natural beauty. Perfect for busy professionals who want to look polished without spending hours on their routine.',
  'HIGH - This addresses a major pain point for working professionals who want to look their best but have limited time for elaborate makeup routines.',
  'Excellent strategic fit - makeup and beauty content consistently performs well with professional audiences, especially content focused on efficiency and results.',
  'test-video-123',
  'Professional Makeup Artist Reveals 10-Minute Morning Routine Secrets',
  'Beauty Pro Channel',
  '00:08:45',
  'awaiting_review'
);

-- Update customer strategy settings to ensure the generation uses proper strategy
UPDATE customers 
SET strategy_settings = jsonb_build_object(
  'contentGoals', ARRAY['drive_engagement', 'build_authority', 'generate_leads'],
  'targetAudience', 'Professional women aged 25-45 who value efficiency and quality',
  'toneStyle', ARRAY['professional', 'friendly', 'practical'],
  'messageStyle', ARRAY['solution_focused', 'time_saving', 'results_oriented'], 
  'communicationStyle', 'Expert but approachable - like a trusted friend who happens to be a professional',
  'contentDepth', 'comprehensive',
  'contentLength', 'long-form',
  'audienceProfile', jsonb_build_object(
    'professionalLevel', 'mid-to-senior',
    'companySize', 'medium_to_large',
    'techSavviness', 'moderate'
  ),
  'campaignStrategy', 'Position as the go-to resource for professional beauty efficiency'
),
brand_settings = jsonb_build_object(
  'brand_voice', 'Expert but approachable - like a trusted friend who happens to be a professional',
  'business_industry', 'Beauty & Professional Services'
)
WHERE user_id = '4ac70ab2-3646-4aba-9ed8-eedda897641c';