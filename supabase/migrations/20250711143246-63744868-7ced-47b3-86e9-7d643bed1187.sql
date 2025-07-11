-- Update the test article preview to use the correct user_id where API keys exist
UPDATE article_previews 
SET user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'
WHERE suggested_title = 'Mastering the Art of Effortless Makeup: A Pro''s Guide';

-- Update the customer record or ensure one exists for this user
INSERT INTO customers (
  user_id, 
  email, 
  full_name,
  strategy_settings,
  brand_settings
) VALUES (
  '65517b9b-945c-4a94-8f99-e6bc2f57f511',
  'test@example.com',
  'Test User',
  jsonb_build_object(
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
  jsonb_build_object(
    'brand_voice', 'Expert but approachable - like a trusted friend who happens to be a professional',
    'business_industry', 'Beauty & Professional Services'
  )
) ON CONFLICT (user_id) DO UPDATE SET
  strategy_settings = EXCLUDED.strategy_settings,
  brand_settings = EXCLUDED.brand_settings;