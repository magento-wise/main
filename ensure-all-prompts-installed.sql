-- 🚀 COMPLETE PROMPT SYSTEM INSTALLATION & VERIFICATION SCRIPT
-- This script ensures ALL prompt types are properly installed and the system runs smoothly

-- ============================================================================
-- PHASE 1: VERIFY PROMPT INFRASTRUCTURE
-- ============================================================================

-- 1.1: Check if all required tables exist
SELECT 
    '📋 TABLE EXISTENCE CHECK' as check_type,
    table_name,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_name = t.table_name AND table_schema = 'public'
        ) THEN '✅ EXISTS'
        ELSE '❌ MISSING'
    END as status
FROM (VALUES 
    ('platform_default_prompts'),
    ('user_prompt_overrides'),
    ('banner_generation_prompts'),
    ('user_banner_settings'),
    ('customers'),
    ('owner_config')
) AS t(table_name)
ORDER BY table_name;

-- 1.2: Create missing tables if needed
CREATE TABLE IF NOT EXISTS public.platform_default_prompts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prompt_type TEXT NOT NULL,
    prompt_name TEXT NOT NULL,
    prompt_content TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    version TEXT DEFAULT '1.0.0',
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(prompt_type, prompt_name, version)
);

CREATE TABLE IF NOT EXISTS public.user_prompt_overrides (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    prompt_type TEXT NOT NULL,
    custom_prompt TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, prompt_type)
);

CREATE TABLE IF NOT EXISTS public.banner_generation_prompts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    prompt_name TEXT NOT NULL,
    prompt_content TEXT NOT NULL,
    style_preferences JSONB DEFAULT '{}',
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_banner_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    default_style TEXT DEFAULT 'modern',
    default_colors JSONB DEFAULT '{"primary": "#3B82F6", "secondary": "#1F2937", "accent": "#F59E0B"}',
    default_fonts JSONB DEFAULT '{"heading": "Inter", "body": "Inter"}',
    auto_generate BOOLEAN DEFAULT true,
    require_approval BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id)
);

-- ============================================================================
-- PHASE 2: INSTALL ALL REQUIRED PROMPT TYPES
-- ============================================================================

-- 2.1: Article Generation Prompts
INSERT INTO public.platform_default_prompts (
    prompt_type, prompt_name, prompt_content, description, is_active, version, metadata
) VALUES (
    'article_generation',
    'Default Article Generation',
    'You are an expert content writer who creates high-quality, SEO-optimized articles from video transcripts. Your goal is to transform spoken content into engaging, well-structured written articles that maintain the original insights while improving readability and search engine optimization.

### Content Strategy Integration
- **Brand Voice**: {{customer.brand_settings.brand_voice || "Professional and engaging"}}
- **Target Audience**: {{customer.audience_aspirations || "Business professionals"}}
- **Content Goals**: {{customer.strategy_settings.contentGoals || "Inform and educate"}}
- **SEO Keywords**: {{customer.seo_keywords || "Industry-relevant terms"}}

### Article Structure Requirements
1. **Compelling Headline**: Create an SEO-optimized title that captures the main value proposition
2. **Engaging Introduction**: Hook readers with the key benefit or insight
3. **Well-Organized Body**: Use clear headings, subheadings, and bullet points
4. **Actionable Content**: Include practical tips, examples, and takeaways
5. **Strong Conclusion**: Summarize key points and include a call-to-action

### Quality Standards
- Maintain factual accuracy from the original video
- Ensure content flows logically and is easy to read
- Optimize for search engines while prioritizing user value
- Include relevant examples and case studies when appropriate
- Write in the specified brand voice and tone

Transform the provided video transcript into a comprehensive, valuable article that serves your target audience.',
    'Default system prompt for generating articles from video transcripts',
    true,
    '1.0.0',
    '{"category": "content_generation", "priority": "high"}'
) ON CONFLICT (prompt_type, prompt_name, version) DO NOTHING;

-- 2.2: Claude Enhancement Prompts
INSERT INTO public.platform_default_prompts (
    prompt_type, prompt_name, prompt_content, description, is_active, version, metadata
) VALUES (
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
    'Claude AI enhancement prompt for article improvement and SEO optimization',
    true,
    '1.0.0',
    '{"category": "article_enhancement", "priority": "high"}'
) ON CONFLICT (prompt_type, prompt_name, version) DO NOTHING;

-- 2.3: Article Reviews/Preview Generation
INSERT INTO public.platform_default_prompts (
    prompt_type, prompt_name, prompt_content, description, is_active, version, metadata
) VALUES (
    'article_reviews',
    'Article Preview Generation',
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

### Analysis Guidelines:
- Focus on business value and actionable insights
- Ensure titles are compelling and SEO-friendly
- Highlight unique angles that differentiate from generic content
- Consider the strategic fit for the business''s content strategy
- Assess the potential for audience engagement and conversion

### Context Integration:
- **User Strategy**: {{customer.strategy_settings || "General business focus"}}
- **Target Audience**: {{customer.audience_aspirations || "Business professionals"}}
- **Brand Voice**: {{customer.brand_settings.brand_voice || "Professional"}}

Video Information:
Title: {{video_title}}
Channel: {{channel_name}}
Transcript: {{transcript}}',
    'Generate strategic article previews from YouTube video content',
    true,
    '1.0.0',
    '{"category": "content_analysis", "priority": "high"}'
) ON CONFLICT (prompt_type, prompt_name, version) DO NOTHING;

-- 2.4: Banner Generation Prompts
INSERT INTO public.platform_default_prompts (
    prompt_type, prompt_name, prompt_content, description, is_active, version, metadata
) VALUES (
    'banner_generation',
    'Default Banner Template',
    'Create a professional, high-quality banner image for the article titled "{article_title}".

### Visual Requirements:
- **Style**: {{design_style || "Modern and professional"}}
- **Mood**: {{visual_mood || "Engaging and authoritative"}}
- **Brand Colors**: {{brand_colors || "Professional blue and white palette"}}
- **Industry Context**: {{business_industry || "Business/Technology"}}

### Content Integration:
- **Article Topic**: {article_content}
- **Key Message**: {article_excerpt}
- **Target Audience**: {{customer.audience_aspirations || "Business professionals"}}

### Technical Specifications:
- Horizontal banner format (16:9 aspect ratio)
- High resolution (1792x1024 pixels minimum)
- Professional quality suitable for web publication
- No text overlays unless specifically requested
- Clean, modern design aesthetic

### Brand Alignment:
- **Elements to Include**: {{preferred_elements || "Clean typography, professional imagery"}}
- **Elements to Avoid**: {{avoid_elements || "Cluttered design, unprofessional elements"}}
- **Inspiration Keywords**: {{inspiration_keywords || "Professional, modern, trustworthy"}}

### Custom Instructions:
{{custom_prompt || "Create a visually appealing banner that represents the article content professionally"}}

The banner should be immediately recognizable as relating to the specific article topic while maintaining brand consistency and professional appeal.',
    'Default template for AI banner generation with brand customization',
    true,
    '1.0.0',
    '{"category": "visual_generation", "priority": "medium"}'
) ON CONFLICT (prompt_type, prompt_name, version) DO NOTHING;

-- 2.5: WordPress Publishing Prompts
INSERT INTO public.platform_default_prompts (
    prompt_type, prompt_name, prompt_content, description, is_active, version, metadata
) VALUES (
    'wordpress_publishing',
    'WordPress Publishing Format',
    'Format the provided article content for optimal WordPress publication. Ensure the content is properly structured for web publication with appropriate formatting, meta information, and SEO optimization.

### Formatting Requirements:
1. **Title Optimization**: Ensure the title is SEO-friendly and under 60 characters
2. **Meta Description**: Create a compelling meta description (150-160 characters)
3. **Content Structure**: Use proper HTML headings (H2, H3) for better SEO
4. **Paragraph Formatting**: Ensure readable paragraph lengths (2-4 sentences)
5. **Internal Linking**: Suggest relevant internal link opportunities
6. **Call-to-Action**: Include appropriate CTAs based on content goals

### SEO Optimization:
- **Keywords**: Naturally integrate target keywords
- **Readability**: Ensure content is scannable with bullet points and subheadings
- **Featured Snippet**: Structure content to potentially capture featured snippets
- **Schema Markup**: Suggest relevant schema markup opportunities

### WordPress-Specific Formatting:
- **Categories**: Suggest appropriate WordPress categories
- **Tags**: Recommend relevant tags for better discoverability
- **Excerpt**: Create a compelling excerpt for archive pages
- **Featured Image**: Ensure featured image is properly referenced

### Brand Integration:
- **Brand Voice**: {{customer.brand_settings.brand_voice || "Professional"}}
- **Company Info**: {{customer.company || "Your Company"}}
- **Website Context**: {{customer.website_analysis_data || "Business website"}}

Output the formatted content ready for WordPress publication with all necessary meta information and optimization suggestions.',
    'Format articles for optimal WordPress publication with SEO optimization',
    true,
    '1.0.0',
    '{"category": "publishing", "priority": "medium"}'
) ON CONFLICT (prompt_type, prompt_name, version) DO NOTHING;

-- 2.6: Claude Stage 5 (Final Polish)
INSERT INTO public.platform_default_prompts (
    prompt_type, prompt_name, prompt_content, description, is_active, version, metadata
) VALUES (
    'claude_stage5',
    'Final Polish & Quality Assurance',
    'You are performing the final quality assurance and polish on an article before publication. This is the last step to ensure the content meets the highest standards for publication.

### Final Quality Checks:
1. **Content Accuracy**: Verify all facts, statistics, and claims are accurate
2. **Grammar & Style**: Ensure perfect grammar, spelling, and writing style
3. **Brand Consistency**: Confirm the content aligns with brand voice and messaging
4. **SEO Optimization**: Final check on keyword integration and meta optimization
5. **User Experience**: Ensure content is engaging and provides clear value

### Polish Requirements:
- **Readability**: Optimize for easy scanning and comprehension
- **Flow**: Ensure smooth transitions between sections
- **Engagement**: Add compelling elements that keep readers interested
- **Authority**: Strengthen credibility with expert insights
- **Actionability**: Ensure readers have clear next steps

### Brand Alignment Check:
- **Voice**: {{customer.brand_settings.brand_voice || "Professional and engaging"}}
- **Audience**: {{customer.audience_aspirations || "Business professionals"}}
- **Goals**: {{customer.strategy_settings.contentGoals || "Inform and educate"}}

### Final Output Format:
POLISHED_TITLE: [Final optimized title]

POLISHED_CONTENT: [Complete article with final polish applied]

QUALITY_SUMMARY: [Brief summary of final improvements made]

PUBLICATION_READINESS: [Confirmation that content is ready for publication]

### Quality Standards:
- Publication-ready quality with no errors
- Optimized for both human readers and search engines
- Aligned with brand strategy and voice
- Provides clear value to the target audience
- Includes appropriate calls-to-action

Perform the final polish now to ensure this content exceeds publication standards.',
    'Final quality assurance and polish before article publication',
    true,
    '1.0.0',
    '{"category": "quality_assurance", "priority": "high"}'
) ON CONFLICT (prompt_type, prompt_name, version) DO NOTHING;

-- 2.7: YouTube Channel Suggestion
INSERT INTO public.platform_default_prompts (
    prompt_type, prompt_name, prompt_content, description, is_active, version, metadata
) VALUES (
    'youtube_channel_suggestion',
    'Smart Channel Discovery',
    'You are an expert YouTube channel analyst and content strategist. Your task is to analyze and recommend YouTube channels that would be valuable sources of content for the user''s business and audience.

### Analysis Criteria:
1. **Content Relevance**: How well the channel''s content aligns with user''s industry and interests
2. **Authority Score**: Channel''s credibility and expertise in their field
3. **Engagement Quality**: Audience engagement levels and community interaction
4. **Content Consistency**: Regular publishing schedule and content quality
5. **Strategic Fit**: How well the channel''s content would serve the user''s audience

### User Context:
- **Industry**: {{customer.business_industry || "Business/Technology"}}
- **Target Audience**: {{customer.audience_aspirations || "Business professionals"}}
- **Content Goals**: {{customer.strategy_settings.contentGoals || "Inform and educate"}}
- **Brand Voice**: {{customer.brand_settings.brand_voice || "Professional"}}

### Recommendation Format:
For each recommended channel, provide:

{
  "channel_name": "Channel Name",
  "channel_url": "YouTube URL",
  "subscriber_count": "Subscriber count",
  "authority_score": "High/Medium/Low",
  "relevance_score": "High/Medium/Low", 
  "content_quality": "High/Medium/Low",
  "posting_frequency": "Daily/Weekly/Monthly",
  "why_recommended": "Specific reasons this channel is valuable",
  "content_angles": ["Angle 1", "Angle 2", "Angle 3"],
  "strategic_value": "How this channel serves your content strategy"
}

### Discovery Guidelines:
- Focus on channels with consistent, high-quality content
- Prioritize channels that serve your target audience
- Consider both large and niche channels for diverse perspectives
- Evaluate content depth and expertise level
- Assess potential for generating valuable article content

Analyze the provided channel information and generate strategic recommendations.',
    'Intelligent YouTube channel discovery and recommendation system',
    true,
    '1.0.0',
    '{"category": "channel_discovery", "priority": "medium"}'
) ON CONFLICT (prompt_type, prompt_name, version) DO NOTHING;

-- 2.8: SEO Enhancement (Additional)
INSERT INTO public.platform_default_prompts (
    prompt_type, prompt_name, prompt_content, description, is_active, version, metadata
) VALUES (
    'seo_enhancement',
    'Advanced SEO Optimization',
    'You are an SEO expert specializing in content optimization. Your task is to enhance article content for maximum search engine visibility while maintaining readability and user value.

### SEO Enhancement Areas:
1. **Keyword Optimization**: Natural integration of target keywords
2. **Title Tags**: Compelling, keyword-rich titles under 60 characters
3. **Meta Descriptions**: Engaging descriptions that encourage clicks
4. **Header Structure**: Proper H1, H2, H3 hierarchy for SEO
5. **Internal Linking**: Strategic internal link opportunities
6. **Featured Snippets**: Structure content to capture featured snippets

### Technical SEO Elements:
- **Schema Markup**: Recommend appropriate structured data
- **Image Alt Text**: Optimize images for accessibility and SEO
- **URL Structure**: Suggest SEO-friendly URL slugs
- **Content Length**: Ensure optimal content length for topic depth
- **Readability**: Balance SEO with human readability

### User Context:
- **Target Keywords**: {{customer.seo_keywords || "Industry-relevant terms"}}
- **Industry**: {{customer.business_industry || "Business"}}
- **Audience**: {{customer.audience_aspirations || "Professionals"}}
- **Competition Level**: {{seo_competition || "Medium"}}

### Enhancement Output:
SEO_OPTIMIZED_TITLE: [Keyword-optimized title]

META_DESCRIPTION: [Compelling meta description]

OPTIMIZED_CONTENT: [Content with SEO enhancements]

SEO_RECOMMENDATIONS: [Specific SEO improvement suggestions]

KEYWORD_INTEGRATION: [Summary of keyword optimization]

### Quality Standards:
- Natural keyword integration (avoid keyword stuffing)
- Maintain content quality and readability
- Focus on user intent and search behavior
- Optimize for both desktop and mobile search
- Consider voice search optimization

Apply advanced SEO techniques to maximize search visibility.',
    'Advanced SEO optimization for maximum search engine visibility',
    true,
    '1.0.0',
    '{"category": "seo_optimization", "priority": "high"}'
) ON CONFLICT (prompt_type, prompt_name, version) DO NOTHING;

-- ============================================================================
-- PHASE 3: ENABLE ROW LEVEL SECURITY
-- ============================================================================

-- 3.1: Enable RLS on all prompt tables
ALTER TABLE public.platform_default_prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_prompt_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banner_generation_prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_banner_settings ENABLE ROW LEVEL SECURITY;

-- 3.2: Create RLS policies for platform_default_prompts
DROP POLICY IF EXISTS "Anyone can view active default prompts" ON public.platform_default_prompts;
CREATE POLICY "Anyone can view active default prompts" ON public.platform_default_prompts
    FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "System can manage default prompts" ON public.platform_default_prompts;
CREATE POLICY "System can manage default prompts" ON public.platform_default_prompts
    FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- 3.3: Create RLS policies for user_prompt_overrides
DROP POLICY IF EXISTS "Users can manage their own prompt overrides" ON public.user_prompt_overrides;
CREATE POLICY "Users can manage their own prompt overrides" ON public.user_prompt_overrides
    FOR ALL USING (auth.uid() = user_id);

-- 3.4: Create RLS policies for banner_generation_prompts
DROP POLICY IF EXISTS "Users can manage their own banner prompts" ON public.banner_generation_prompts;
CREATE POLICY "Users can manage their own banner prompts" ON public.banner_generation_prompts
    FOR ALL USING (auth.uid() = user_id);

-- 3.5: Create RLS policies for user_banner_settings
DROP POLICY IF EXISTS "Users can manage their own banner settings" ON public.user_banner_settings;
CREATE POLICY "Users can manage their own banner settings" ON public.user_banner_settings
    FOR ALL USING (auth.uid() = user_id);

-- ============================================================================
-- PHASE 4: CREATE HELPER FUNCTIONS
-- ============================================================================

-- 4.1: Function to get effective prompt (with hierarchy)
CREATE OR REPLACE FUNCTION public.get_effective_prompt(
    p_user_id UUID,
    p_prompt_type TEXT
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $
DECLARE
    v_prompt TEXT;
BEGIN
    -- Level 1: Check for user override (highest priority)
    SELECT custom_prompt INTO v_prompt
    FROM public.user_prompt_overrides
    WHERE user_id = p_user_id 
        AND prompt_type = p_prompt_type 
        AND is_active = true
    LIMIT 1;
    
    IF v_prompt IS NOT NULL THEN
        RETURN v_prompt;
    END IF;
    
    -- Level 2: Check for platform default (fallback)
    SELECT prompt_content INTO v_prompt
    FROM public.platform_default_prompts
    WHERE prompt_type = p_prompt_type 
        AND is_active = true
    ORDER BY version DESC
    LIMIT 1;
    
    RETURN COALESCE(v_prompt, 'Default prompt not found for type: ' || p_prompt_type);
END;
$;

-- 4.2: Function to get all prompt types status
CREATE OR REPLACE FUNCTION public.get_prompt_system_status()
RETURNS TABLE (
    prompt_type TEXT,
    has_default BOOLEAN,
    user_overrides_count BIGINT,
    last_updated TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $
BEGIN
    RETURN QUERY
    WITH required_types AS (
        SELECT unnest(ARRAY[
            'article_generation',
            'claude_enhancement',
            'article_reviews',
            'banner_generation',
            'wordpress_publishing',
            'claude_stage5',
            'youtube_channel_suggestion',
            'seo_enhancement'
        ]) as type_name
    ),
    defaults AS (
        SELECT 
            prompt_type,
            MAX(updated_at) as last_updated
        FROM public.platform_default_prompts 
        WHERE is_active = true
        GROUP BY prompt_type
    ),
    overrides AS (
        SELECT 
            prompt_type,
            COUNT(*) as override_count
        FROM public.user_prompt_overrides 
        WHERE is_active = true
        GROUP BY prompt_type
    )
    SELECT 
        rt.type_name,
        (d.prompt_type IS NOT NULL) as has_default,
        COALESCE(o.override_count, 0) as user_overrides_count,
        d.last_updated
    FROM required_types rt
    LEFT JOIN defaults d ON rt.type_name = d.prompt_type
    LEFT JOIN overrides o ON rt.type_name = o.prompt_type
    ORDER BY rt.type_name;
END;
$;

-- 4.3: Function to create default banner settings for users
CREATE OR REPLACE FUNCTION public.ensure_user_banner_settings(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $
BEGIN
    INSERT INTO public.user_banner_settings (
        user_id,
        default_style,
        default_colors,
        default_fonts,
        auto_generate,
        require_approval
    ) VALUES (
        p_user_id,
        'modern',
        '{"primary": "#3B82F6", "secondary": "#1F2937", "accent": "#F59E0B"}',
        '{"heading": "Inter", "body": "Inter"}',
        true,
        false
    )
    ON CONFLICT (user_id) DO NOTHING;
END;
$;

-- ============================================================================
-- PHASE 5: VERIFICATION & TESTING
-- ============================================================================

-- 5.1: Verify all prompt types are installed
SELECT 
    '🎯 PROMPT INSTALLATION VERIFICATION' as check_type,
    prompt_type,
    prompt_name,
    is_active,
    version,
    CASE 
        WHEN is_active THEN '✅ ACTIVE'
        ELSE '❌ INACTIVE'
    END as status
FROM public.platform_default_prompts
ORDER BY prompt_type;

-- 5.2: Check prompt system health
SELECT 
    '📊 PROMPT SYSTEM HEALTH' as check_type,
    prompt_type,
    has_default,
    user_overrides_count,
    last_updated,
    CASE 
        WHEN has_default THEN '✅ READY'
        ELSE '❌ MISSING DEFAULT'
    END as system_status
FROM public.get_prompt_system_status()
ORDER BY prompt_type;

-- 5.3: Test prompt hierarchy function
SELECT 
    '🧪 PROMPT HIERARCHY TEST' as test_type,
    'Testing get_effective_prompt function' as description,
    LENGTH(public.get_effective_prompt(
        '00000000-0000-0000-0000-000000000000'::UUID, 
        'article_generation'
    )) as prompt_length,
    CASE 
        WHEN LENGTH(public.get_effective_prompt(
            '00000000-0000-0000-0000-000000000000'::UUID, 
            'article_generation'
        )) > 100 THEN '✅ FUNCTION WORKS'
        ELSE '❌ FUNCTION ISSUE'
    END as test_result;

-- ============================================================================
-- PHASE 6: GRANT PERMISSIONS
-- ============================================================================

-- 6.1: Grant function permissions
GRANT EXECUTE ON FUNCTION public.get_effective_prompt(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_prompt_system_status() TO authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_user_banner_settings(UUID) TO authenticated;

-- 6.2: Grant table permissions
GRANT SELECT ON public.platform_default_prompts TO authenticated;
GRANT ALL ON public.user_prompt_overrides TO authenticated;
GRANT ALL ON public.banner_generation_prompts TO authenticated;
GRANT ALL ON public.user_banner_settings TO authenticated;

-- ============================================================================
-- PHASE 7: CREATE INDEXES FOR PERFORMANCE
-- ============================================================================

-- 7.1: Create performance indexes
CREATE INDEX IF NOT EXISTS idx_platform_prompts_type_active ON public.platform_default_prompts(prompt_type, is_active);
CREATE INDEX IF NOT EXISTS idx_user_overrides_user_type ON public.user_prompt_overrides(user_id, prompt_type);
CREATE INDEX IF NOT EXISTS idx_banner_prompts_user_active ON public.banner_generation_prompts(user_id, is_default);
CREATE INDEX IF NOT EXISTS idx_banner_settings_user ON public.user_banner_settings(user_id);

-- ============================================================================
-- COMPLETION SUMMARY
-- ============================================================================

SELECT 
    '🎉 PROMPT SYSTEM INSTALLATION COMPLETE' as message,
    'All prompt types installed and configured' as status,
    COUNT(*) as total_prompts_installed,
    'System ready for smooth operation' as next_step
FROM public.platform_default_prompts 
WHERE is_active = true;

-- Final verification
SELECT 
    '📋 FINAL SYSTEM CHECK' as check_type,
    CASE 
        WHEN COUNT(*) >= 8 THEN '✅ ALL PROMPTS INSTALLED'
        ELSE '❌ MISSING PROMPTS: ' || (8 - COUNT(*))::TEXT
    END as installation_status,
    COUNT(*) as installed_count,
    '8' as required_count
FROM public.platform_default_prompts 
WHERE is_active = true;

SELECT 
    '🚀 SYSTEM READY' as final_status,
    'Your prompt system is now fully configured and ready for smooth operation!' as message,
    NOW() as completed_at;