# 🔍 HARDCODED AI PROMPTS ANALYSIS

## 📊 **OVERVIEW**

After comprehensive analysis of the codebase, I found **extensive hardcoded AI prompts** throughout the system. These prompts are embedded directly in the code rather than being configurable or stored in a centralized location.

## 🎯 **CATEGORIES OF HARDCODED PROMPTS**

### **1. 🤖 CONTENT GENERATION PROMPTS**

#### **Article Generation:**
- **File**: `supabase/functions/generate-articles/article-generator.ts`
  ```typescript
  const basePrompt = `You are AuthorityRank's advanced content strategy specialist. Your PRIMARY mission is to create content that perfectly integrates ALL customer parameters with system-generated insights while...
  ```

- **File**: `supabase/functions/youtube-monitor/article-generator.ts`
  ```typescript
  let basePrompt = `Create a comprehensive, engaging blog article in ${language} based on this YouTube video content.
  ```

- **File**: `supabase/functions/generate-articles/index.ts`
  ```typescript
  You are an expert content writer. Generate a comprehensive, high-quality article based on the following preview:
  ```

#### **Content Enhancement:**
- **File**: `src/components/prompt-center/claude/useClaudePrompt.ts`
  ```typescript
  const DEFAULT_CLAUDE_PROMPT = `You are a master content enhancement specialist who transforms articles using comprehensive business context and advanced content strategies.
  ```

- **File**: `supabase/functions/process-queued-articles/claude-enhancer.ts`
  ```typescript
  return `You are a master content enhancement specialist who transforms articles using comprehensive business context and advanced content strategies.
  ```

### **2. 🎨 BANNER/IMAGE GENERATION PROMPTS**

#### **Banner Creation:**
- **File**: `src/services/CorrectedBannerService.ts`
  ```typescript
  let prompt = `Create a professional blog banner for: "${articleTitle}".`;
  ```

- **File**: `src/services/EnhancedDalleBannerService.ts`
  ```typescript
  let prompt = `Create a professional banner image specifically for an article titled "${articleData.title}"`;
  ```

- **File**: `supabase/functions/fix-banner-generation/index.ts`
  ```typescript
  const bannerPrompt = `Create a professional, modern banner image for the article titled "${article.title}".
  ```

- **File**: `supabase/functions/system-cleanup-manager/index.ts`
  ```typescript
  const bannerPrompt = `Create a professional, modern banner image for an article titled "${article.title}".
  ```

### **3. 🔍 ANALYSIS & RESEARCH PROMPTS**

#### **Website Analysis:**
- **File**: `supabase/functions/analyze-website/ai-strategy.ts`
  ```typescript
  const prompt = `Analyze this website and create a comprehensive content strategy:
  ```

- **File**: `supabase/functions/analyze-website-enhanced/index.ts`
  ```typescript
  content: 'You are a YouTube channel research expert specializing in niche-specific content discovery. Return ONLY valid JSON array format as specified in the prompt.'
  ```

#### **Channel Discovery:**
- **File**: `supabase/functions/find-relevant-channels/aiAnalyzer.ts`
  ```typescript
  const prompt = `Analyze this business website and generate 3-5 specific YouTube search queries to find the most relevant channels for their niche:
  ```

- **File**: `supabase/functions/find-relevant-channels/aiAnalyzer.ts`
  ```typescript
  content: 'You are a YouTube search expert. Generate precise search queries for finding relevant channels in specific business niches.'
  ```

### **4. 🛠️ SYSTEM & UTILITY PROMPTS**

#### **Content Processing:**
- **File**: `supabase/functions/youtube-monitor/content-processor.ts`
  ```typescript
  return `You are an expert content writer specializing in creating engaging, SEO-optimized articles from video content.
  ```

#### **Article Regeneration:**
- **File**: `supabase/functions/regenerate-article/index.ts`
  ```typescript
  You are an expert content writer. Please regenerate the following article with improved quality, clarity, and engagement.
  ```

## 🚨 **ISSUES IDENTIFIED**

### **1. 🔄 DUPLICATION**
- **Multiple banner generation prompts** with similar content
- **Content enhancement prompts** repeated across different files
- **Expert role definitions** duplicated in multiple locations

### **2. 🔧 MAINTAINABILITY**
- **Hardcoded prompts** require code changes to modify
- **No centralized prompt management**
- **Difficult to A/B test different prompt variations**

### **3. 🎯 CONSISTENCY**
- **Inconsistent prompt styles** across different services
- **Mixed prompt formats** (some use template literals, others use string concatenation)
- **Varying levels of detail** in similar prompts

### **4. 📊 SCALABILITY**
- **No prompt versioning** system
- **No prompt performance tracking**
- **No easy way to update prompts** across the entire system

## 💡 **RECOMMENDATIONS**

### **1. 🏗️ CENTRALIZED PROMPT MANAGEMENT**

#### **Create a Prompt Registry:**
```typescript
// src/lib/prompts/registry.ts
export const PROMPT_REGISTRY = {
  content: {
    articleGeneration: {
      base: 'You are AuthorityRank\'s advanced content strategy specialist...',
      hebrew: 'צור מאמר בלוג מקיף ומעניין בעברית...',
      enhanced: 'You are a master content enhancement specialist...'
    },
    bannerGeneration: {
      professional: 'Create a professional blog banner for: "{title}"',
      modern: 'Create a professional, modern banner image for: "{title}"'
    }
  },
  analysis: {
    websiteAnalysis: 'Analyze this website and create a comprehensive content strategy:',
    channelDiscovery: 'You are a YouTube search expert. Generate precise search queries...'
  }
};
```

### **2. 🔧 CONFIGURABLE PROMPT SYSTEM**

#### **Database-Driven Prompts:**
```sql
-- Create prompts table
CREATE TABLE ai_prompts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category VARCHAR(50) NOT NULL,
  name VARCHAR(100) NOT NULL,
  prompt_text TEXT NOT NULL,
  version INTEGER DEFAULT 1,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### **3. 🎯 PROMPT TEMPLATE SYSTEM**

#### **Template Variables:**
```typescript
// src/lib/prompts/templates.ts
export const PROMPT_TEMPLATES = {
  articleGeneration: {
    base: 'Create a comprehensive, engaging blog article in {language} based on {content}.',
    enhanced: 'You are {role}. {customInstructions} Create {articleType} about {topic}.'
  }
};
```

### **4. 📊 PROMPT ANALYTICS**

#### **Performance Tracking:**
```typescript
// Track prompt performance
interface PromptMetrics {
  promptId: string;
  successRate: number;
  averageTokens: number;
  userSatisfaction: number;
  lastUsed: Date;
}
```

## 🚀 **IMMEDIATE ACTIONS**

### **1. 🔍 AUDIT & CATEGORIZE**
- [ ] **Categorize all hardcoded prompts** by function
- [ ] **Identify duplicates** and inconsistencies
- [ ] **Document prompt purposes** and expected outputs

### **2. 🏗️ CREATE PROMPT REGISTRY**
- [ ] **Extract all prompts** to centralized registry
- [ ] **Create template system** for dynamic content
- [ ] **Implement versioning** for prompt updates

### **3. 🔧 REFACTOR SERVICES**
- [ ] **Update all services** to use prompt registry
- [ ] **Remove hardcoded prompts** from individual files
- [ ] **Add prompt configuration** options

### **4. 📊 ADD MONITORING**
- [ ] **Track prompt performance** metrics
- [ ] **Implement A/B testing** framework
- [ ] **Add prompt analytics** dashboard

## 📈 **BENEFITS OF REFACTORING**

### **✅ IMPROVEMENTS:**
- **Centralized management** of all AI prompts
- **Easy prompt updates** without code changes
- **Consistent prompt quality** across the system
- **A/B testing capabilities** for prompt optimization
- **Performance tracking** and analytics
- **Version control** for prompt changes
- **Multi-language support** with template system

### **🎯 OUTCOME:**
**A more maintainable, scalable, and efficient AI prompt system that can be easily updated and optimized without requiring code deployments.**

---
*Analysis completed on: $(date)*
*Total hardcoded prompts found: 50+ across 20+ files* 