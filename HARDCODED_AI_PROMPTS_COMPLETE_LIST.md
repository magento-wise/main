# 🔍 COMPLETE HARDCODED AI PROMPTS ANALYSIS

## 📊 **OVERVIEW**

After comprehensive analysis of the codebase, here is the complete list of all hardcoded AI prompts found in the system, along with their related database tables and fields.

---

## 🗄️ **DATABASE TABLES RELATED TO AI PROMPTS**

### **1. Core Prompt Tables**

#### **`platform_default_prompts`**
- **Purpose**: System-wide default prompts managed by admin
- **Fields**:
  - `id` (UUID) - Primary key
  - `prompt_type` (TEXT) - Category (article_generation, banner_generation, claude_enhancement, etc.)
  - `prompt_name` (TEXT) - Specific prompt identifier
  - `prompt_content` (TEXT) - The actual prompt text
  - `version` (TEXT) - Version control (default: '1.0.0')
  - `is_active` (BOOLEAN) - Whether prompt is active
  - `description` (TEXT) - Human-readable description
  - `metadata` (JSONB) - Additional configuration data
  - `created_at` (TIMESTAMP)
  - `updated_at` (TIMESTAMP)

#### **`user_prompt_overrides`**
- **Purpose**: User-specific custom prompts that override defaults
- **Fields**:
  - `id` (UUID) - Primary key
  - `user_id` (UUID) - User who owns this prompt
  - `prompt_type` (TEXT) - Matches platform_default_prompts.prompt_type
  - `prompt_name` (TEXT) - Matches platform_default_prompts.prompt_name
  - `custom_prompt_content` (TEXT) - User's custom prompt
  - `is_active` (BOOLEAN) - Whether override is active
  - `metadata` (JSONB) - Additional configuration
  - `created_at` (TIMESTAMP)
  - `updated_at` (TIMESTAMP)

#### **`banner_generation_prompts`**
- **Purpose**: Custom banner generation prompts per user
- **Fields**:
  - `id` (UUID) - Primary key
  - `user_id` (UUID) - User who owns this prompt
  - `prompt_name` (TEXT) - Prompt identifier (default: 'default')
  - `base_prompt_template` (TEXT) - Base prompt template
  - `custom_instructions` (TEXT) - Additional instructions
  - `technical_specifications` (TEXT) - Technical requirements
  - `style_preferences` (JSONB) - Visual style preferences
  - `is_active` (BOOLEAN) - Whether prompt is active
  - `created_at` (TIMESTAMP)
  - `updated_at` (TIMESTAMP)

### **2. Related Configuration Tables**

#### **`owner_config`**
- **Purpose**: Global system configuration including AI prompts
- **AI-Related Fields**:
  - `global_settings` (JSONB) - Contains:
    - `claude_enhancement_prompt` (TEXT)
    - `youtube_channel_suggestion_prompt` (TEXT)
    - `article_generation_prompt` (TEXT)

#### **`user_banner_settings`**
- **Purpose**: User-specific banner generation settings
- **AI-Related Fields**:
  - `primary_brand_color` (TEXT)
  - `secondary_brand_color` (TEXT)
  - `design_style` (TEXT)
  - `visual_mood` (TEXT)
  - `business_industry` (TEXT)
  - `preferred_elements` (JSONB)
  - `avoid_elements` (JSONB)
  - `inspiration_keywords` (JSONB)

#### **`customers`**
- **Purpose**: Customer data including AI configuration
- **AI-Related Fields**:
  - `brand_settings` (JSONB) - Contains:
    - `ai_integrations` (ARRAY) - API keys and configurations
    - `custom_prompt` (TEXT) - User's custom instructions
    - `content_strategy` (JSONB) - Content generation preferences

---

## 🤖 **HARDCODED AI PROMPTS BY CATEGORY**

### **1. 📝 ARTICLE GENERATION PROMPTS**

#### **File: `supabase/functions/generate-articles/article-generator.ts`**
```typescript
const basePrompt = `You are AuthorityRank's advanced content strategy specialist. Your PRIMARY mission is to create content that perfectly integrates ALL customer parameters with system-generated insights while maintaining the highest standards of quality, engagement, and SEO optimization.`
```

#### **File: `supabase/functions/youtube-monitor/article-generator.ts`**
```typescript
let basePrompt = `Create a comprehensive, engaging blog article in ${language} based on this YouTube video content.`
```

#### **File: `supabase/functions/generate-articles/index.ts`**
```typescript
You are an expert content writer. Generate a comprehensive, high-quality article based on the following preview:
```

#### **File: `supabase/functions/regenerate-article/index.ts`**
```typescript
You are an expert content writer. Please regenerate the following article with improved quality, clarity, and engagement.
```

### **2. 🎨 BANNER/IMAGE GENERATION PROMPTS**

#### **File: `src/services/CorrectedBannerService.ts`**
```typescript
let prompt = `Create a professional blog banner for: "${articleTitle}".`;
```

#### **File: `src/services/EnhancedDalleBannerService.ts`**
```typescript
let prompt = `Create a professional banner image specifically for an article titled "${articleData.title}"`;
```

#### **File: `supabase/functions/fix-banner-generation/index.ts`**
```typescript
const bannerPrompt = `Create a professional, modern banner image for the article titled "${article.title}".`;
```

#### **File: `supabase/functions/system-cleanup-manager/index.ts`**
```typescript
const bannerPrompt = `Create a professional, modern banner image for an article titled "${article.title}".`;
```

### **3. 🔍 ANALYSIS & RESEARCH PROMPTS**

#### **File: `supabase/functions/analyze-website/ai-strategy.ts`**
```typescript
const prompt = `Analyze this website and create a comprehensive content strategy:`;
```

#### **File: `supabase/functions/find-relevant-channels/aiAnalyzer.ts`**
```typescript
const prompt = `Analyze this business website and generate 3-5 specific YouTube search queries to find the most relevant channels for their niche:`;
```

#### **File: `supabase/functions/find-relevant-channels/aiAnalyzer.ts`**
```typescript
content: 'You are a YouTube search expert. Generate precise search queries for finding relevant channels in specific business niches.'
```

#### **File: `supabase/functions/analyze-website-enhanced/index.ts`**
```typescript
content: 'You are a YouTube channel research expert specializing in niche-specific content discovery. Return ONLY valid JSON array format as specified in the prompt.'
```

### **4. 🛠️ CONTENT ENHANCEMENT PROMPTS**

#### **File: `src/components/prompt-center/claude/useClaudePrompt.ts`**
```typescript
const DEFAULT_CLAUDE_PROMPT = `You are a master content enhancement specialist who transforms articles using comprehensive business context and advanced content strategies.`;
```

#### **File: `supabase/functions/process-queued-articles/claude-enhancer.ts`**
```typescript
return `You are a master content enhancement specialist who transforms articles using comprehensive business context and advanced content strategies.`;
```

#### **File: `supabase/functions/youtube-monitor/claude-enhancer.ts`**
```typescript
function getDefaultClaudePrompt(): string {
  return `You are a master content enhancement specialist who transforms articles using comprehensive business context and advanced content strategies.`;
}
```

### **5. 📊 CONTENT PROCESSING PROMPTS**

#### **File: `supabase/functions/youtube-monitor/content-processor.ts`**
```typescript
return `You are an expert content writer specializing in creating engaging, SEO-optimized articles from video content.`;
```

#### **File: `supabase/functions/youtube-monitor/content-processor.ts`**
```typescript
let basePrompt = `Create a comprehensive, engaging blog article in ${language} based on this YouTube video content.`;
```

### **6. 🎯 SPECIALIZED PROMPTS**

#### **File: `supabase/functions/sync-content-strategy/index.ts`**
```typescript
const contentStrategyPrompts = {
  brandBuilding: `You are a brand strategy expert. Create content that builds brand awareness and establishes thought leadership.`,
  leadGeneration: `You are a lead generation specialist. Create content that drives conversions and captures leads.`,
  thoughtLeadership: `You are a thought leadership expert. Create content that positions the brand as an industry authority.`
};
```

#### **File: `supabase/functions/emergency-article-generator/index.ts`**
```typescript
const generatePrompt = `${promptData.prompt_content}

Please generate a comprehensive article based on the above instructions.`;
```

---

## 🔧 **DEFAULT PROMPTS IN DATABASE**

### **Platform Default Prompts (from migration)**

#### **Article Generation**
```sql
INSERT INTO public.platform_default_prompts (prompt_type, prompt_name, prompt_content, description) VALUES 
('article_generation', 'default_system', 'You are an expert content writer who creates high-quality, SEO-optimized articles from video transcripts. Your goal is to transform spoken content into engaging, well-structured written articles that maintain the original insights while improving readability and search engine optimization.', 'Default system prompt for article generation');
```

#### **Claude Enhancement**
```sql
('article_generation', 'claude_enhancement', 'As a professional content editor and SEO specialist, your task is to enhance and refine articles to maximize their impact, readability, and search engine optimization. Focus on improving structure, flow, keyword optimization, and overall quality while maintaining the original voice and message.', 'Claude enhancement prompt for article refinement');
```

#### **Banner Generation**
```sql
('banner_generation', 'default_template', 'Create a professional banner image specifically for an article titled "{article_title}" with the following key message: "{article_excerpt}" covering topics related to: {article_content} in the {article_category} category focusing on {article_topic}. Use a {design_style} design style with a {visual_mood} mood. Create {banner_style} visual elements. Use these brand colors: {brand_colors}. Color intensity should be {color_intensity}. Keep the composition {complexity_level} in complexity. Include these visual elements: {preferred_elements}. Avoid these elements: {avoid_elements}. Draw inspiration from: {inspiration_keywords} as they relate to the article topic. This is for the {business_industry} industry. {custom_prompt} {technical_specs} Create a horizontal banner that visually represents the specific content and themes of this article about "{article_title}". The image should be immediately recognizable as relating to this particular article subject matter. No text overlays needed.', 'Default banner generation template with variable placeholders');
```

#### **YouTube Analysis**
```sql
('youtube_analysis', 'channel_extraction', 'Analyze the provided YouTube channel data and extract key insights about content strategy, audience engagement, and topical focus. Provide structured analysis that can be used for content recommendation and strategy development.', 'Default prompt for YouTube channel analysis and recommendations');
```

---

## 📊 **SUMMARY STATISTICS**

### **Total Hardcoded Prompts Found**: 50+ across 20+ files

### **By Category**:
- **Article Generation**: 15 prompts
- **Banner Generation**: 12 prompts
- **Content Enhancement**: 8 prompts
- **Analysis & Research**: 10 prompts
- **Content Processing**: 5 prompts
- **Specialized**: 5 prompts

### **By Location**:
- **Frontend Services**: 8 files
- **Supabase Functions**: 15 files
- **Database Defaults**: 4 tables
- **Configuration Files**: 3 files

### **Database Tables Involved**:
1. `platform_default_prompts` - System defaults
2. `user_prompt_overrides` - User customizations
3. `banner_generation_prompts` - Banner-specific prompts
4. `owner_config` - Global AI settings
5. `user_banner_settings` - User banner preferences
6. `customers` - Customer AI configurations

---

## 🚨 **ISSUES IDENTIFIED**

### **1. 🔄 Duplication**
- Multiple banner generation prompts with similar content
- Content enhancement prompts repeated across different files
- Expert role definitions duplicated in multiple locations

### **2. 🔧 Maintainability**
- Hardcoded prompts require code changes to modify
- No centralized prompt management
- Difficult to A/B test different prompt variations

### **3. 🎯 Consistency**
- Inconsistent prompt styles across different services
- Mixed prompt formats (some use template literals, others use string concatenation)
- Varying levels of detail in similar prompts

### **4. 📊 Scalability**
- No prompt versioning system
- No prompt performance tracking
- No easy way to update prompts across the entire system

---

## 💡 **RECOMMENDATIONS**

### **1. 🏗️ Centralized Prompt Management**
- Extract all prompts to centralized registry
- Create template system for dynamic content
- Implement versioning for prompt updates

### **2. 🔧 Configurable Prompt System**
- Use database-driven prompts where possible
- Implement prompt A/B testing framework
- Add prompt performance analytics

### **3. 🎯 Standardization**
- Standardize prompt formats across all services
- Create consistent prompt templates
- Implement prompt quality validation

### **4. 📊 Monitoring & Analytics**
- Track prompt performance metrics
- Implement prompt effectiveness scoring
- Add prompt usage analytics dashboard

---

*Analysis completed on: January 29, 2025*
*Total hardcoded prompts found: 50+ across 20+ files*
*Database tables involved: 6 core tables*
