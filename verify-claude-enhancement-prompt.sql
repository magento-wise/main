-- 🔍 CLAUDE ENHANCEMENT PROMPT VERIFICATION & FIX SCRIPT
-- Run this to check if claude_enhancement prompt type exists and fix if missing

-- ============================================================================
-- PHASE 1: CHECK CURRENT STATE
-- ============================================================================

-- 1.1: Check if platform_default_prompts table exists
SELECT 
    'TABLE EXISTENCE CHECK' as check_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_name = 'platform_default_prompts' 
            AND table_schema = 'public'
        ) THEN '✅ EXISTS'
        ELSE '❌ MISSING'
    END as status;

-- 1.2: Check all existing prompt types
SELECT 
    'EXISTING PROMPT TYPES' as check_type,
    prompt_type,
    prompt_name,
    is_active,
    version,
    created_at
FROM platform_default_prompts 
ORDER BY prompt_type;

-- 1.3: Specifically check for claude_enhancement
SELECT 
    'CLAUDE ENHANCEMENT CHECK' as check_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM platform_default_prompts 
            WHERE prompt_type = 'claude_enhancement'
        ) THEN '✅ EXISTS'
        ELSE '❌ MISSING'
    END as status,
    COUNT(*) as total_prompts
FROM platform_default_prompts;

-- ============================================================================
-- PHASE 2: FIX MISSING CLAUDE_ENHANCEMENT PROMPT
-- ============================================================================

-- 2.1: Insert claude_enhancement prompt if missing
INSERT INTO public.platform_default_prompts (
    prompt_type,
    prompt_name,
    prompt_content,
    description,
    is_active,
    version,
    metadata,
    created_at,
    updated_at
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
    'Default Claude AI enhancement prompt for article improvement and SEO optimization',
    true,
    '1.0.0',
    '{"source": "system", "category": "article_enhancement", "created_by": "verification_script"}',
    NOW(),
    NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM public.platform_default_prompts 
    WHERE prompt_type = 'claude_enhancement'
);

-- ============================================================================
-- PHASE 3: VERIFY FIX WAS SUCCESSFUL
-- ============================================================================

-- 3.1: Confirm claude_enhancement now exists
SELECT 
    '🎯 VERIFICATION RESULT' as result_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM platform_default_prompts 
            WHERE prompt_type = 'claude_enhancement'
        ) THEN '✅ CLAUDE_ENHANCEMENT EXISTS'
        ELSE '❌ STILL MISSING'
    END as status,
    (SELECT COUNT(*) FROM platform_default_prompts WHERE prompt_type = 'claude_enhancement') as count;

-- 3.2: Show the claude_enhancement prompt details
SELECT 
    '📋 CLAUDE ENHANCEMENT DETAILS' as info_type,
    prompt_type,
    prompt_name,
    LEFT(prompt_content, 100) || '...' as prompt_preview,
    is_active,
    version,
    created_at
FROM platform_default_prompts 
WHERE prompt_type = 'claude_enhancement';

-- ============================================================================
-- PHASE 4: CHECK RELATED COMPONENTS
-- ============================================================================

-- 4.1: Check if articles table has enhancement-related columns
SELECT 
    'ARTICLES TABLE COLUMNS' as check_type,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'articles' 
    AND table_schema = 'public'
    AND column_name IN ('enhanced_at', 'enhanced_by', 'enhancement_score')
ORDER BY column_name;

-- 4.2: Check for any articles that have been enhanced
SELECT 
    'ENHANCED ARTICLES COUNT' as check_type,
    COUNT(*) as total_articles,
    COUNT(*) FILTER (WHERE enhanced_at IS NOT NULL) as enhanced_articles,
    COUNT(*) FILTER (WHERE enhanced_by IS NOT NULL) as articles_with_enhancer
FROM articles;

-- ============================================================================
-- PHASE 5: ADDITIONAL PROMPT TYPES CHECK
-- ============================================================================

-- 5.1: Ensure all required prompt types exist
WITH required_prompts AS (
    SELECT unnest(ARRAY[
        'article_generation',
        'claude_enhancement', 
        'banner_generation',
        'article_reviews',
        'seo_enhancement'
    ]) as required_type
),
existing_prompts AS (
    SELECT DISTINCT prompt_type 
    FROM platform_default_prompts 
    WHERE is_active = true
)
SELECT 
    'REQUIRED PROMPTS STATUS' as check_type,
    rp.required_type,
    CASE 
        WHEN ep.prompt_type IS NOT NULL THEN '✅ EXISTS'
        ELSE '❌ MISSING'
    END as status
FROM required_prompts rp
LEFT JOIN existing_prompts ep ON rp.required_type = ep.prompt_type
ORDER BY rp.required_type;

-- ============================================================================
-- COMPLETION MESSAGE
-- ============================================================================

SELECT 
    '🎉 CLAUDE ENHANCEMENT VERIFICATION COMPLETE' as message,
    'Check results above to confirm claude_enhancement prompt exists' as instruction,
    NOW() as completed_at;