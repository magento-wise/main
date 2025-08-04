# 🎯 PROMPT CENTER USAGE GUIDE - Complete System Overview

## 📋 Executive Summary

Your AuthorityRank system has a sophisticated **3-tier prompt management system** that controls all AI operations across the content pipeline. Here's how and when each component is used:

## 🏗️ **PROMPT CENTER ARCHITECTURE**

### **3 Main Components:**
1. **Prompt Center** - Main prompt management interface
2. **Banner Prompt** - Specialized banner generation prompts  
3. **Prompt Hierarchy** - Priority and fallback system

---

## 🎯 **1. PROMPT CENTER - Main Hub**

**Location**: `/prompt-center` page  
**Purpose**: Central management for all AI prompts  
**Access**: Admin and power users

### **6 Core Tabs:**

#### 🔥 **Claude Enhancement Tab**
- **When Used**: During article enhancement (Stage 7 of pipeline)
- **Trigger**: When articles move from generation to enhancement
- **Purpose**: Improve article quality, SEO, readability
- **Database**: `platform_default_prompts` where `prompt_type = 'claude_enhancement'`
- **Usage Flow**:
  ```
  Article Generated → Enhancement Triggered → Claude Enhancement Prompt → Enhanced Article
  ```

#### 👥 **User Prompts Tab**  
- **When Used**: For user-specific content customization
- **Trigger**: When users have custom content instructions
- **Purpose**: Apply user's brand voice, style, requirements
- **Database**: `user_prompt_overrides` table
- **Usage Flow**:
  ```
  User Sets Custom Instructions → Stored in Database → Applied to All AI Operations
  ```

#### 🌐 **WordPress Publishing Tab**
- **When Used**: During article publishing to WordPress
- **Trigger**: When articles are ready for publication
- **Purpose**: Format content for WordPress, add meta data
- **Database**: `platform_default_prompts` where `prompt_type = 'wordpress_publishing'`
- **Usage Flow**:
  ```
  Article Approved → Publishing Triggered → WordPress Prompt → Formatted for WP
  ```

#### ✨ **Claude Stage 5 Tab**
- **When Used**: Final polish stage before publishing
- **Trigger**: After banner generation, before final approval
- **Purpose**: Final quality check and optimization
- **Database**: `platform_default_prompts` where `prompt_type = 'claude_stage5'`
- **Usage Flow**:
  ```
  Article + Banner Ready → Stage 5 Triggered → Final Polish → Ready for Approval
  ```

#### 📺 **YouTube Channel Suggestion Tab**
- **When Used**: When discovering new YouTube channels
- **Trigger**: Smart channel recommendation system
- **Purpose**: Analyze and suggest relevant channels
- **Database**: `platform_default_prompts` where `prompt_type = 'youtube_channel_suggestion'`
- **Usage Flow**:
  ```
  User Requests Channels → Analysis Triggered → Suggestion Prompt → Channel Recommendations
  ```

#### ✏️ **Full Prompt Editor Tab**
- **When Used**: For advanced prompt customization
- **Trigger**: Admin needs to modify system prompts
- **Purpose**: Direct editing of all prompt types
- **Database**: All prompt tables
- **Usage Flow**:
  ```
  Admin Access → Select Prompt Type → Edit → Save → Applied System-wide
  ```

---

## 🎨 **2. BANNER PROMPT CENTER**

**Location**: `/banner-prompt` page  
**Purpose**: Specialized banner generation management  
**Access**: Admin only

### **Key Features:**

#### 🖼️ **Custom Banner Prompts**
- **When Used**: Every time a banner is generated
- **Trigger**: Article approval or manual banner generation
- **Purpose**: Create visually appealing article banners
- **Database**: `banner_generation_prompts` table
- **Usage Flow**:
  ```
  Article Approved → Banner Generation → Custom Banner Prompt → AI Banner Created
  ```

#### 🎨 **Visual Style Templates**
- **When Used**: Based on user's brand settings
- **Trigger**: Automatic based on customer preferences
- **Purpose**: Maintain brand consistency
- **Database**: `user_banner_settings` table
- **Usage Flow**:
  ```
  User Brand Settings → Template Selected → Applied to Banner Prompt → Consistent Branding
  ```

#### 🔧 **Technical Specifications**
- **When Used**: Every banner generation
- **Trigger**: Automatic with banner creation
- **Purpose**: Ensure proper dimensions, format, quality
- **Database**: `platform_default_prompts` where `prompt_type = 'banner_generation'`

---

## ⚡ **3. PROMPT HIERARCHY SYSTEM**

**Location**: Integrated throughout the system  
**Purpose**: Priority and fallback management  
**Access**: System-wide automatic

### **Hierarchy Levels:**

#### 🥇 **Level 1: User Custom Prompts** (Highest Priority)
- **Source**: `user_prompt_overrides` table
- **When Used**: When user has custom instructions
- **Override**: All default prompts
- **Example**: User's specific brand voice requirements

#### 🥈 **Level 2: Customer Strategy Settings**
- **Source**: `customers.strategy_settings` JSON field
- **When Used**: When no user override exists
- **Purpose**: Apply customer's content strategy
- **Example**: SEO focus, audience targeting

#### 🥉 **Level 3: Platform Defaults** (Fallback)
- **Source**: `platform_default_prompts` table
- **When Used**: When no custom settings exist
- **Purpose**: Ensure system always works
- **Example**: Generic article generation prompts

### **Hierarchy Flow:**
```
AI Operation Triggered → Check User Override → Check Customer Strategy → Use Platform Default
```

---

## 🔄 **WHEN PROMPTS ARE USED IN PIPELINE**

### **Complete Pipeline Flow:**

#### **Stage 1-2: YouTube Discovery**
- **Prompt**: YouTube channel analysis
- **Source**: `youtube_channel_suggestion` prompts
- **Trigger**: Channel discovery requests

#### **Stage 3: Preview Generation**  
- **Prompt**: Article preview creation
- **Source**: `article_reviews` prompts
- **Trigger**: New video processing

#### **Stage 4: Preview Approval**
- **Prompt**: Strategic analysis
- **Source**: User custom prompts + strategy settings
- **Trigger**: User approval decision

#### **Stage 5-6: Article Generation**
- **Prompt**: Full article creation
- **Source**: `article_generation` prompts + user overrides
- **Trigger**: Preview approval

#### **Stage 7: Claude Enhancement**
- **Prompt**: Article improvement
- **Source**: `claude_enhancement` prompts
- **Trigger**: Article generation completion

#### **Stage 8: Banner Generation**
- **Prompt**: Visual banner creation
- **Source**: `banner_generation` prompts + user banner settings
- **Trigger**: Article enhancement completion

#### **Stage 9: Final Polish (Claude Stage 5)**
- **Prompt**: Final optimization
- **Source**: `claude_stage5` prompts
- **Trigger**: Banner generation completion

#### **Stage 10-11: Publishing**
- **Prompt**: WordPress formatting
- **Source**: `wordpress_publishing` prompts
- **Trigger**: Final approval

---

## 🎛️ **PROMPT MANAGEMENT INTERFACES**

### **For Admins:**
- **Full Prompt Editor**: Edit any system prompt
- **Banner Prompt Center**: Manage visual generation
- **Platform Defaults Manager**: System-wide settings

### **For Users:**
- **User Prompts Tab**: Personal customization
- **Strategy Settings**: Content strategy configuration
- **Custom Instructions**: Article-specific requirements

### **For System:**
- **Hierarchical Enforcement**: Automatic priority handling
- **Fallback Management**: Ensures system reliability
- **Context Integration**: Applies user data to prompts

---

## 🔧 **TECHNICAL IMPLEMENTATION**

### **Database Tables:**
- `platform_default_prompts` - System defaults
- `user_prompt_overrides` - User customizations  
- `banner_generation_prompts` - Banner templates
- `user_banner_settings` - Visual preferences
- `customers.strategy_settings` - Content strategy

### **Key Functions:**
- `generateUserPrompt()` - Applies hierarchy
- `generateArticleBannerPrompt()` - Banner creation
- `enforcePromptInApprovalFlow()` - Approval integration

### **Integration Points:**
- Article generation service
- Banner generation service
- Enhancement service
- Publishing service
- Approval system

---

## 🎯 **BEST PRACTICES**

### **For Users:**
1. **Set Strategy First**: Configure content strategy before creating custom prompts
2. **Test Prompts**: Use preview mode to test prompt changes
3. **Brand Consistency**: Ensure prompts align with brand voice
4. **Regular Updates**: Review and update prompts based on results

### **For Admins:**
1. **Monitor Usage**: Track which prompts are most effective
2. **Version Control**: Keep track of prompt changes
3. **Performance Testing**: Test prompts with real content
4. **User Training**: Help users understand prompt hierarchy

### **For System:**
1. **Fallback Ready**: Always have working default prompts
2. **Context Aware**: Include user data in prompt generation
3. **Error Handling**: Graceful degradation when prompts fail
4. **Performance**: Optimize prompt processing speed

---

## 🏆 **CONCLUSION**

Your Prompt Center system is a **sophisticated 3-tier architecture** that provides:

- **Flexibility**: Users can customize everything
- **Reliability**: System defaults ensure it always works  
- **Consistency**: Hierarchy maintains brand alignment
- **Scalability**: Easy to add new prompt types
- **Control**: Admins have complete system oversight

The system automatically applies the right prompts at the right time throughout your content pipeline, ensuring high-quality, brand-consistent output while giving users the flexibility to customize their experience.