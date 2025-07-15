# Custom AI Instructions - Functional Schema & Summary

## 🎯 Feature Overview
The Custom AI Instructions feature allows users to create personalized AI guidance that enhances how the system generates article content. All instructions work together to provide comprehensive, layered customization.

## 📊 Database Schema

### Core Table: `user_prompt_overrides`
```sql
CREATE TABLE user_prompt_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  customer_id UUID NOT NULL,
  prompt_type TEXT NOT NULL DEFAULT 'content_generation',
  prompt_name TEXT NOT NULL,
  custom_prompt_content TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Unique constraint to prevent duplicates
ALTER TABLE user_prompt_overrides 
ADD CONSTRAINT user_prompt_overrides_user_id_prompt_type_prompt_name_key 
UNIQUE (user_id, prompt_type, prompt_name);
```

### Key Fields Explained:
- **`user_id`** - Links to authenticated user
- **`customer_id`** - Links to customer record  
- **`prompt_type`** - Always 'content_generation' for this feature
- **`prompt_name`** - Unique identifier (auto-generated with timestamp)
- **`custom_prompt_content`** - The actual AI instructions
- **`is_active`** - Controls if instruction is used (always true for this feature)
- **`metadata`** - Stores source info and article_id when applicable

## 🔄 System Flow Diagram

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   User Creates  │    │   Stored in     │    │   Used During   │
│   Instruction   │───▶│   Database      │───▶│   Article       │
│   via Strategy  │    │   (Multiple     │    │   Generation    │
│   Page          │    │   Records)      │    │   (Combined)    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   CRUD          │    │   All Active    │    │   Base Prompt   │
│   Operations:   │    │   Instructions  │    │   +             │
│   • Create      │    │   Retrieved     │    │   ALL Custom    │
│   • Read        │    │   Together      │    │   Instructions  │
│   • Update      │    │                 │    │   Combined      │
│   • Delete      │    │                 │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🏗️ Application Architecture

### Frontend Components
```
src/components/strategy/CustomizeAIInstructionsBlock.tsx
├── 📋 Instructions Table
│   ├── Date Column
│   ├── Custom Prompt Column (editable)
│   ├── Source Badge
│   ├── Status Badge
│   └── Actions (Edit/Delete)
├── ➕ Add New Form
└── 🔄 Real-time Updates
```

### Backend Integration
```
src/components/articles/EnhanceArticleButton.tsx
├── 🔍 Fetch ALL Instructions
├── 🔗 Combine Instructions
├── 📝 Generate Enhanced Prompt
└── 🤖 Send to AI Service
```

## 📋 Feature Capabilities

### ✅ User Interface (Strategy Page)
- **View All Instructions**: Table showing all custom instructions with dates
- **Add New Instructions**: Form to create new AI guidance
- **Edit Existing**: Inline editing of instruction content
- **Delete Instructions**: Remove unwanted instructions with confirmation
- **Status Indicators**: Shows which instructions are "Latest" vs "Active"
- **Source Tracking**: Badges show whether instruction came from "Strategy" or "Dashboard"

### ✅ Data Management
- **Unique Naming**: Auto-generated names with timestamps to prevent conflicts
- **Soft Activation**: All instructions are kept active and used together
- **Metadata Tracking**: Stores source information and context
- **Chronological Ordering**: Instructions displayed newest first

### ✅ AI Integration
- **Cumulative Instructions**: ALL instructions are combined when generating content
- **Hierarchical Prompting**: Base prompt + all custom instructions layered together
- **Article-Specific**: Can target specific articles when needed
- **Fallback System**: Uses global settings if no custom instructions exist

## 🔄 Data Flow Process

### 1. **Instruction Creation**
```javascript
User Input → Validation → Database Insert → UI Update → Success Toast
```

### 2. **Instruction Retrieval**
```javascript
Page Load → Database Query → Sort by Date → Display in Table
```

### 3. **Article Enhancement**
```javascript
User Clicks Enhance → Fetch ALL Instructions → Combine Prompts → 
Send to AI → Update Article → Show Success
```

### 4. **Instruction Management**
```javascript
Edit/Delete Action → Database Update → Local State Update → UI Refresh
```

## 🎛️ Configuration Options

### Instruction Sources
- **"Strategy"** - Created from the Strategy page
- **"Dashboard"** - Created from article-specific contexts
- **"System"** - Default fallback (not used in current implementation)

### Status Types
- **"Latest"** - Most recently created instruction
- **"Active"** - All other instructions that are still being used

## 🔐 Security & Permissions

### Row Level Security (RLS)
- Users can only see/edit their own instructions
- Instructions are scoped to specific customer accounts
- All operations require authentication

### Validation Rules
- Instruction content cannot be empty
- Unique constraint prevents duplicate prompt names
- Timestamps prevent naming conflicts

## 📊 Usage Examples

### Example 1: Basic Instruction
```
"Please always use a conversational tone and include actionable tips"
```

### Example 2: Advanced Instruction
```
"For technical content:
- Use bullet points for key concepts
- Include code examples when relevant
- Add a 'Common Pitfalls' section
- End with next steps"
```

### Example 3: Combined Usage
When user has 3 instructions, the AI receives:
```
[BASE PROMPT]

=== ADDITIONAL CUSTOM INSTRUCTIONS ===

Apply ALL of the following custom instructions:

=== Custom Instruction 1 (Jan 15, 2025) ===
[First instruction content]

=== Custom Instruction 2 (Jan 10, 2025) ===
[Second instruction content]

=== Custom Instruction 3 (Jan 5, 2025) ===
[Third instruction content]
```

## 🚀 Benefits

### For Users
- **Incremental Customization**: Build up instructions over time
- **Contextual Control**: Different instructions for different needs
- **Visual Management**: Easy-to-use table interface
- **Persistent Memory**: Instructions saved and applied automatically

### For Content Quality
- **Consistency**: Same instructions applied to all articles
- **Personalization**: Reflects user's unique style and requirements
- **Flexibility**: Can be modified without affecting past work
- **Layered Guidance**: Multiple aspects can be controlled simultaneously

## 🔄 Future Enhancements

### Potential Improvements
- **Instruction Templates**: Pre-built instruction sets
- **Conditional Logic**: Apply different instructions based on content type
- **Versioning**: Track changes to individual instructions
- **Import/Export**: Share instruction sets between users
- **Analytics**: Track which instructions improve content quality

---

## 📝 Summary

The Custom AI Instructions feature provides a powerful, user-friendly way to personalize AI content generation. By storing multiple instructions that work together, users can build sophisticated AI guidance that evolves with their needs while maintaining consistent quality across all generated content.

The system is designed for scalability, security, and ease of use, making it simple for users to create highly customized AI assistants for their content creation workflow.