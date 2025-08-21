# Article Approval Flow Documentation

## What Happens When User Approves Article Preview in "New Suggestions"

### 1. **User Interface Action**
- User clicks the "Approve" button (green checkmark) on an article preview in the "New Suggestions" tab
- Button shows "Approving & Enhancing..." with spinning icon during processing
- Preview card gets a blinking blue border animation to indicate processing

### 2. **Frontend Processing (NewSuggestionsTab.tsx)**
```typescript
// Calls ApprovalService with these parameters:
ApprovalService.approvePreview({
  previewId: "preview-uuid",
  userId: "user-auth-id", 
  autoGenerate: true  // Triggers automatic content generation
})
```

### 3. **Database Function Call (approve_preview_safely)**
The ApprovalService calls the `approve_preview_safely` database function which:

**Updates Preview Status:**
```sql
UPDATE article_previews 
SET 
  status = 'approved',
  approved_at = NOW()
WHERE id = preview_id;
```

**Creates New Article Record:**
```sql
INSERT INTO articles (
  user_id,
  preview_id, 
  title,
  video_id,
  workflow_stage,
  status,
  queued_for_generation_at
) VALUES (
  current_user_id,
  preview_id,
  preview_record.suggested_title,
  preview_record.video_id,
  'queued_for_generation',  -- Initial stage
  'generating',             -- Initial status
  NOW()
);
```

**Links Preview to Article:**
```sql
UPDATE article_previews 
SET 
  generation_article_id = new_article_id,
  moved_to_generation_at = NOW()
WHERE id = preview_id;
```

### 4. **Content Generation Process**
After database function succeeds, the ApprovalService triggers content generation:

**Current Implementation (Fallback):**
- Tries to call database function `generate_article_content_directly` (doesn't exist)
- Falls back to client-side content generation using `createBasicArticleContent()`

**Content Generation Steps:**
1. Fetches article and preview data
2. Generates structured article content with:
   - Title from preview
   - Summary and strategic value
   - Implementation steps
   - Professional conclusion
3. Updates article record:
```sql
UPDATE articles 
SET 
  content = generated_content,
  excerpt = generated_excerpt,
  workflow_stage = 'awaiting_final_approval',  -- Final stage
  status = 'pending',
  full_article_generated_at = NOW(),
  enhanced_by = 'Fallback Generator',
  enhanced_at = NOW()
WHERE id = article_id;
```

### 5. **User Feedback**
- Success toast: "✅ Article Approved & Enhanced! 🎉"
- Subtitle: "We're generating your enhanced article with Claude AI. Watch for the blinking indicator!"
- Preview card shows processing animation with bouncing dots
- After completion, preview disappears from "New Suggestions"

---

## What Articles Are Displayed in "Awaiting Final Approval"

### **Query Filter**
Articles appear in "Awaiting Final Approval" when they match:
```sql
SELECT * FROM articles 
WHERE workflow_stage = 'awaiting_final_approval'
AND user_id = current_user_id
ORDER BY created_at DESC;
```

### **Article Requirements**
To appear in "Awaiting Final Approval", an article must have:

**Required Fields:**
- ✅ `workflow_stage = 'awaiting_final_approval'`
- ✅ `user_id` (matches current user)
- ✅ `content` (generated article content)
- ✅ `title` (from preview)
- ✅ `status = 'pending'` (awaiting user decision)

**Optional Fields:**
- `excerpt` (article summary)
- `full_article_generated_at` (generation timestamp)
- `enhanced_by` (generation method)
- `preview_id` (link to original preview)

### **Article Properties**
Articles in this stage have:

**Content Status:**
- ✅ Full article content generated
- ✅ Ready for user review
- ✅ Can be approved for publishing
- ✅ Can be rejected back to drafts

**Available Actions:**
- **Approve** → Moves to publishing queue
- **Reject** → Moves to rejected/drafts
- **Edit** → Opens content editor
- **Regenerate** → Triggers new content generation

### **Data Flow Summary**
```
New Suggestions (Preview) 
    ↓ [User Approves]
Database Function (approve_preview_safely)
    ↓ [Creates Article Record]
Content Generation (Fallback)
    ↓ [Generates Content]
Awaiting Final Approval (Article)
    ↓ [User Reviews & Approves]
Publishing Queue
```

### **Current Issues & Status**
- ✅ Database functions work correctly
- ✅ Article creation works
- ✅ Content generation fallback works
- ❌ Edge Functions not accessible (502 errors)
- ✅ Articles successfully move to "Awaiting Final Approval"
- ✅ Processing animations work correctly

### **Database Tables Involved**
1. **article_previews** - Stores preview data, gets status updated to 'approved'
2. **articles** - New record created, content generated, moved to 'awaiting_final_approval'
3. **processing_events** - Tracks generation progress and events