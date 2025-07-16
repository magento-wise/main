-- Ensure all required prompt types exist in platform_default_prompts table

-- Insert claude_enhancement prompt type if it doesn't exist
INSERT INTO public.platform_default_prompts (
  prompt_type,
  prompt_name,
  prompt_content,
  description,
  is_active,
  version,
  metadata
) 
SELECT 
  'claude_enhancement',
  'Claude AI Enhancement Prompt',
  'You are an expert content writer and AI content enhancer. Your task is to take existing article content and enhance it using the following guidelines:

### 1. Content Enhancement Objectives
- **Improve readability and engagement** while maintaining the original message
- **Enhance SEO optimization** with natural keyword integration
- **Add depth and authority** through expert insights and examples
- **Strengthen the narrative flow** and logical progression

### 2. Brand & Voice Alignment
- **Brand Voice**: {{customer.brand_settings.brand_voice || customer.website_analysis_data.tone_of_voice || "Expert but accessible"}}
- **Target Audience**: {{customer.audience_aspirations || "General business audience"}}
- **Communication Style**: {{customer.strategy_settings.communicationStyle || "Professional and engaging"}}

### 3. Content Strategy Implementation
Apply the user''s complete content strategy:
- **Content Goals**: {{customer.strategy_settings.contentGoals || "Inform and educate"}}
- **Message Psychology**: {{customer.strategy_settings.messageStyle || "Authoritative and trustworthy"}}
- **Content Depth**: {{customer.strategy_settings.contentDepth || "Comprehensive"}}
- **Content Length**: {{customer.strategy_settings.contentLength || "Long-form"}}

### 4. Enhancement Instructions
1. **Structure Enhancement**: Improve headings, subheadings, and paragraph organization
2. **Content Depth**: Add relevant examples, case studies, and actionable insights
3. **SEO Optimization**: Naturally integrate keywords and improve meta-friendly content
4. **Engagement Boost**: Add compelling hooks, transitions, and calls-to-action
5. **Authority Building**: Include expert perspectives and credible references

### 5. Output Format
Provide the enhanced article in this exact format:

ENHANCED_TITLE: [Improved SEO-optimized title aligned with brand voice]

ENHANCED_CONTENT: [The complete enhanced article with improved structure, depth, and engagement]

ENHANCEMENT_SUMMARY: [Brief summary of key improvements made]

### 6. Quality Standards
- Maintain factual accuracy and original intent
- Ensure all content aligns with the user''s brand voice and strategy
- Create content that provides genuine value to the target audience
- Optimize for both human readers and search engines

Begin enhancement now based on the provided article content and user strategy.',
  'Default Claude AI enhancement prompt for article improvement',
  true,
  '1.0.0',
  '{"source": "system", "category": "article_enhancement"}'
WHERE NOT EXISTS (
  SELECT 1 FROM public.platform_default_prompts 
  WHERE prompt_type = 'claude_enhancement'
);

-- Insert article_reviews prompt type if it doesn't exist  
INSERT INTO public.platform_default_prompts (
  prompt_type,
  prompt_name,
  prompt_content,
  description,
  is_active,
  version,
  metadata
) 
SELECT 
  'article_reviews',
  'Article Reviews Prompt',
  'You are an expert content strategist and AI article reviewer. Your task is to analyze YouTube video content and generate comprehensive article previews that help business owners make informed decisions about content creation.

For the provided video transcript and metadata, create a detailed JSON response with this exact structure:

{
  "suggested_title": "SEO-optimized article title that captures the main value proposition",
  "summary": "2-3 sentence summary highlighting the key insights and business value",
  "strategic_value": "Brief explanation of why this content would be valuable for the target audience",
  "key_points": [
    "Main takeaway 1",
    "Main takeaway 2", 
    "Main takeaway 3"
  ],
  "target_audience": "Primary audience who would benefit from this content",
  "content_angle": "The unique perspective or approach this article would take",
  "estimated_reading_time": "X min read",
  "seo_potential": "High/Medium/Low based on topic relevance and search potential",
  "business_relevance": "How this content aligns with business goals and audience needs"
}

Guidelines:
- Focus on business value and actionable insights
- Ensure titles are compelling and SEO-friendly
- Highlight unique angles that differentiate from generic content
- Consider the strategic fit for the business''s content strategy
- Assess the potential for audience engagement and conversion

Video Information:
Title: {{video_title}}
Channel: {{channel_name}}
Transcript: {{transcript}}',
  'Default prompt for generating article previews from YouTube videos',
  true,
  '1.0.0',
  '{"source": "system", "category": "article_preview"}'
WHERE NOT EXISTS (
  SELECT 1 FROM public.platform_default_prompts 
  WHERE prompt_type = 'article_reviews'
);

-- Update existing article_reviews prompt in owner_config if it exists
UPDATE public.owner_config 
SET global_settings = COALESCE(global_settings, '{}')::jsonb || 
    '{"article_reviews_prompt": "You are an expert content strategist and AI article reviewer. Your task is to analyze YouTube video content and generate comprehensive article previews that help business owners make informed decisions about content creation.\n\nFor the provided video transcript and metadata, create a detailed JSON response with this exact structure:\n\n{\n  \"suggested_title\": \"SEO-optimized article title that captures the main value proposition\",\n  \"summary\": \"2-3 sentence summary highlighting the key insights and business value\",\n  \"strategic_value\": \"Brief explanation of why this content would be valuable for the target audience\",\n  \"key_points\": [\n    \"Main takeaway 1\",\n    \"Main takeaway 2\", \n    \"Main takeaway 3\"\n  ],\n  \"target_audience\": \"Primary audience who would benefit from this content\",\n  \"content_angle\": \"The unique perspective or approach this article would take\",\n  \"estimated_reading_time\": \"X min read\",\n  \"seo_potential\": \"High/Medium/Low based on topic relevance and search potential\",\n  \"business_relevance\": \"How this content aligns with business goals and audience needs\"\n}\n\nGuidelines:\n- Focus on business value and actionable insights\n- Ensure titles are compelling and SEO-friendly\n- Highlight unique angles that differentiate from generic content\n- Consider the strategic fit for the business''s content strategy\n- Assess the potential for audience engagement and conversion\n\nVideo Information:\nTitle: {{video_title}}\nChannel: {{channel_name}}\nTranscript: {{transcript}}"}'::jsonb,
    updated_at = now()
WHERE EXISTS (SELECT 1 FROM public.owner_config);

-- Create default banner template for all existing customers if none exists
INSERT INTO public.banner_generation_prompts (
  user_id,
  customer_id,
  prompt_name,
  base_prompt_template,
  custom_instructions,
  technical_specifications,
  is_active,
  style_preferences
) 
SELECT 
  c.user_id,
  c.id,
  'Default Banner Template',
  'Create a professional, high-quality banner image for the article titled "{article_title}".

Style: {design_style} and {visual_mood}
Brand Colors: {brand_colors}
Elements to Include: {preferred_elements}
Elements to Avoid: {avoid_elements}
Industry Context: {business_industry}
Inspiration: {inspiration_keywords}

Technical Requirements: {technical_specs}

Additional Custom Instructions: {custom_prompt}

The banner should be:
- Professional and eye-catching
- Relevant to the article content
- Aligned with the brand aesthetic
- Suitable for web publication
- High resolution and clear
- Without any text overlays (unless specifically requested)',
  'Default custom instructions for banner generation',
  'Create a horizontal banner image, 1792x1024 pixels, high resolution, professional quality, no text overlays unless specifically requested.',
  true,
  '{"defaultStyle": "professional", "colorScheme": "modern"}'
FROM public.customers c
WHERE NOT EXISTS (
  SELECT 1 FROM public.banner_generation_prompts bgp 
  WHERE bgp.user_id = c.user_id 
  AND bgp.customer_id = c.id
  AND bgp.is_active = true
);