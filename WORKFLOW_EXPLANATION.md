# Complete End-to-End Workflow: YouTube Channel to Article Publication

## Phase 1: User Input & Initial Setup
**User Action:** User enters their preferred YouTube channels in the Channel Manager

**Data Stored:**
- `channels` table:
  - `id` (UUID)
  - `user_id` (UUID) - links to auth.users
  - `channel_id` (TEXT) - YouTube channel ID
  - `channel_name` (TEXT)
  - `channel_url` (TEXT)
  - `is_active` (BOOLEAN)
  - `created_at` (TIMESTAMP)
  - `updated_at` (TIMESTAMP)

**API Keys Required:** YouTube API key (for initial channel validation)

---

## Phase 2: Automated Video Discovery & Processing
**System Action:** YouTube Monitor Edge Function runs periodically to discover new videos

**Data Stored:**
- `videos` table:
  - `id` (UUID)
  - `video_id` (TEXT) - YouTube video ID
  - `channel_id` (TEXT)
  - `channel_name` (TEXT)
  - `title` (TEXT)
  - `url` (TEXT)
  - `transcript` (TEXT) - **CRITICAL: Full video transcript**
  - `duration` (TEXT)
  - `created_at` (TIMESTAMP)
  - `updated_at` (TIMESTAMP)

**API Keys Used:** YouTube API key (for fetching video metadata and transcripts)

---

## Phase 3: Article Preview Generation
**System Action:** AI analyzes video transcript and generates article preview

**Data Stored:**
- `article_previews` table:
  - `id` (UUID)
  - `user_id` (UUID)
  - `video_id` (TEXT) - links to videos table
  - `channel_id` (TEXT)
  - `channel_name` (TEXT)
  - `video_title` (TEXT)
  - `video_url` (TEXT)
  - `suggested_title` (TEXT) - AI-generated Hebrew title
  - `suggested_content` (TEXT) - AI-generated preview content
  - `status` (ENUM) - 'draft', 'pending', 'approved', 'rejected'
  - `ai_analysis_metadata` (JSONB) - stores AI analysis details
  - `created_at` (TIMESTAMP)
  - `updated_at` (TIMESTAMP)

**API Keys Used:** OpenAI API key (for content analysis and preview generation)

---

## Phase 4: User Review & Approval
**User Action:** User reviews previews in "New Suggestions" section and approves desired articles

**Data Updated:**
- `article_previews` table:
  - `status` changes from 'pending' to 'approved'
  - `updated_at` timestamp updated

---

## Phase 5: Full Article Generation (Approved Previews)
**System Action:** Approved previews trigger full article generation

**Process:**
1. **Transcript Retrieval:** System fetches the full transcript from `videos` table (saves YouTube API quota)
2. **OpenAI Content Generation:** Uses OpenAI API to generate comprehensive article content
3. **Claude AI Enhancement:** **Claude AI Enhancement Prompt is being used** to refine and enhance the article quality
4. **SEO Optimization:** Applies SEO best practices and keyword optimization

**Claude AI Enhancement Triggers:**
- **Automatic Enhancement:** Runs automatically after article generation for all YouTube Monitor processing
- **Manual Enhancement:** Users can click ⚡ enhancement button on any article in ArticleTable interface
- **Premium Enhancement:** For premium customers with `auto_enhance: true` setting

**Enhancement Process:**
1. **Prompt Configuration:** Checks `owner_config.global_settings.claude_enhancement_prompt` or uses default
2. **API Call:** Calls Supabase Edge Function with `model: 'claude'`, `isEnhancement: true`
3. **Content Processing:** Parses response for `ENHANCED_TITLE:` and `ENHANCED_CONTENT:`
4. **Quality Validation:** Ensures minimum 100 characters and updates with `enhanced_by: 'Claude'`

**Data Stored:**
- `articles` table:
  - `id` (UUID)
  - `preview_id` (UUID) - links to article_previews
  - `user_id` (UUID)
  - `title` (TEXT) - final article title
  - `content` (TEXT) - full article content
  - `seo_keywords` (TEXT[]) - optimized keywords
  - `meta_description` (TEXT)
  - `status` (ENUM) - 'queued_for_generation', 'generating', 'completed', 'failed', 'awaiting_final_approval'
  - `generation_metadata` (JSONB) - stores generation details, AI model used, etc.
  - `claude_enhancement_applied` (BOOLEAN) - tracks if Claude enhancement was used
  - `enhanced_by` (TEXT) - tracks which AI model enhanced the content
  - `enhanced_at` (TIMESTAMP) - when enhancement was applied
  - `created_at` (TIMESTAMP)
  - `updated_at` (TIMESTAMP)

**API Keys Used:** 
- OpenAI API key (primary content generation)
- Google API key (alternative/fallback generation)
- Claude API key (for enhancement step)

---

## Phase 6: Final Approval & Publishing
**User Action:** User reviews completed articles in "Awaiting Final Approval" section

**Data Updated:**
- `articles` table:
  - `status` changes from 'completed' to 'awaiting_final_approval'
  - User can approve for publishing

**Publishing Process:**
- `articles` table:
  - `status` changes to 'queued_for_publishing' then 'publishing'
  - Article gets published to external platform
  - `status` changes to 'published'
  - `published_at` timestamp set

---

## Claude AI Enhancement System

### **Enhancement Triggers**

**1. Manual Enhancement (User-Initiated)**
- **Location:** Article Table interface (`ArticleTable.tsx`)
- **Trigger:** User clicks the ⚡ enhancement button next to any article
- **Component:** `EnhanceArticleButton`
- **Availability:** All articles, can be used multiple times
- **Prompt Source:** Fetches from `owner_config.global_settings.claude_enhancement_prompt` or uses default

**2. Automatic Enhancement (System-Initiated)**
- **Location:** YouTube Monitor background processing (`youtube-monitor/claude-enhancer.ts`)
- **Trigger:** When new articles are generated from approved previews
- **Condition:** Currently enabled for ALL customers (`shouldEnhanceArticle` returns `true`)
- **Timing:** Runs automatically after article generation completes

**3. Premium Enhancement (Programmatic)**
- **Location:** `ArticleEnhancementService.ts`
- **Trigger:** For premium customers with `auto_enhance: true` setting
- **Condition:** User must have `plan: 'premium'` AND `auto_enhance: true`
- **Timing:** During the article generation workflow

### **Enhancement Configuration**

**Prompt Sources:**
- **Primary:** Prompt Center configuration (`/prompt-center`)
- **Database:** `owner_config.global_settings.claude_enhancement_prompt`
- **Fallback:** Hard-coded default prompts in each component

**API Configuration:**
- **Model:** Claude (via Supabase Edge Function)
- **Parameters:** `isEnhancement: true`, temperature: 0.3, max tokens: 3000
- **Response Format:** Parses `ENHANCED_TITLE:` and `ENHANCED_CONTENT:`

**Quality Validation:**
- Minimum 100 characters for enhanced content
- Updates article with `enhanced_by: 'Claude'` and timestamp
- Tracks enhancement history in `generation_metadata`

---

## API Key Management Throughout Workflow

**YouTube API Keys (`youtube_api_keys` table):**
- Used in Phase 2 for video discovery and transcript fetching
- Quota management: `daily_quota_limit`, `daily_quota_used`
- Status tracking: 'active', 'disabled', 'quota_exceeded'

**OpenAI API Keys (`openai_api_keys` table):**
- Used in Phase 3 for preview generation
- Used in Phase 5 for full article generation
- Model preferences: 'gpt-4o-mini', 'gpt-4o', 'gpt-3.5-turbo'
- Quota management: `daily_quota_limit`, `daily_quota_used`

**Google API Keys (`google_api_keys` table):**
- Used as fallback in Phase 5 for article generation
- Model preferences: 'gemini-pro', 'gemini-1.5-pro'
- Quota management: `daily_quota_limit`, `daily_quota_used`

**Claude API Keys (via Supabase secrets):**
- Used in Phase 5 for article enhancement
- Applied after initial OpenAI generation
- Enhances content quality and readability
- Available for manual, automatic, and premium enhancement triggers

---

## Key Workflow Benefits

1. **API Quota Optimization:** Transcripts stored in `videos` table prevent repeated YouTube API calls
2. **Multi-Model Approach:** Uses different AI models for different tasks (OpenAI for generation, Claude for enhancement)
3. **Flexible Enhancement:** Three enhancement triggers (manual, automatic, premium) provide user control
4. **Status Tracking:** Comprehensive status enum tracks articles through entire lifecycle
5. **User Control:** Users can approve/reject at multiple stages and manually enhance articles
6. **Scalability:** Separate API key tables allow for better quota management and fallback mechanisms
7. **Quality Assurance:** Claude enhancement ensures high-quality, publication-ready content 