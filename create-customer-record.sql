-- Create Customer Record for yacov@ygl.co.il
-- Run this in Supabase Dashboard SQL Editor
-- This will create the missing customer record with Hebrew language settings

-- First, let's check if the user exists in auth.users
SELECT id, email, created_at 
FROM auth.users 
WHERE email = 'yacov@ygl.co.il';

-- Create customer record for yacov@ygl.co.il
INSERT INTO public.customers (
  email,
  full_name,
  user_id,
  company_name,
  strategy_settings,
  articles_per_month,
  youtube_channels_limit,
  articles_used_this_month,
  youtube_channels_used,
  current_period_start,
  current_period_end,
  created_at,
  updated_at
) 
SELECT 
  'yacov@ygl.co.il',
  'Yacov',
  id,
  'YGL',
  '{
    "contentGoal": "brandBuilding",
    "messageStyle": ["authoritative"],
    "language": "hebrew",
    "audienceProfile": {
      "ageGroup": "millennials",
      "genderFocus": "neutral",
      "incomeLevel": "middle",
      "education": "university",
      "professionalLevel": "mid-management",
      "companySize": "not-available",
      "techSavviness": "comfortable",
      "lifestyle": "balanced"
    },
    "contentDepth": "overview",
    "communicationStyle": "semiformal",
    "campaignStrategy": "standalone",
    "contentLength": "middle",
    "customPrompt": "",
    "visualDesign": {
      "brand_color_1": "#6366f1",
      "brand_color_2": "#8b5cf6",
      "brand_color_3": "#06b6d4",
      "brand_color_4": "#10b981",
      "brand_color_usage": "Primary for headers, secondary for accents",
      "design_style": "Modern Minimalist",
      "visual_mood": "Professional",
      "color_intensity": 6,
      "use_gradients": false,
      "visual_elements": [],
      "background_style": "Clean",
      "business_industry": "Technology",
      "custom_industry": "",
      "avoid_elements": "",
      "avoid_colors": "",
      "adapt_to_post_mood": false,
      "include_trends": false,
      "image_format": "Square (1024x1024)",
      "image_quality": "HD",
      "visual_complexity": 6,
      "use_photography": false,
      "use_layers": false,
      "enforce_colors": true,
      "enforce_consistency": true,
      "creative_freedom": 5,
      "use_metaphors": false,
      "include_content_icons": true
    },
    "enableLLMO": false,
    "articleStructure": {
      "sections": [
        {
          "id": "opening-hook",
          "title": "Opening Hook",
          "description": "Engaging introduction to capture reader attention",
          "required": true,
          "enabled": true,
          "order": 1
        },
        {
          "id": "main-content",
          "title": "Main Content",
          "description": "Core content and value delivery",
          "required": true,
          "enabled": true,
          "order": 2
        },
        {
          "id": "call-to-action",
          "title": "Call to Action",
          "description": "Clear next steps for the reader",
          "required": true,
          "enabled": true,
          "order": 3
        },
        {
          "id": "summary",
          "title": "Summary",
          "description": "Key takeaways and conclusion",
          "required": false,
          "enabled": true,
          "order": 4
        }
      ],
      "template": null,
      "structureEnabled": true
    }
  }'::jsonb,
  100, -- articles_per_month
  10,  -- youtube_channels_limit
  0,   -- articles_used_this_month
  0,   -- youtube_channels_used
  NOW(), -- current_period_start
  NOW() + INTERVAL '1 month', -- current_period_end
  NOW(), -- created_at
  NOW()  -- updated_at
FROM auth.users 
WHERE email = 'yacov@ygl.co.il'
ON CONFLICT (email) DO UPDATE SET
  strategy_settings = EXCLUDED.strategy_settings,
  updated_at = NOW();

-- Verify the customer was created
SELECT 
  id, 
  email, 
  full_name, 
  strategy_settings->>'language' as language_setting,
  created_at
FROM public.customers 
WHERE email = 'yacov@ygl.co.il'; 