# 🔧 YouTube-to-Article Workflow Fix Guide

## 🎯 Issues Fixed

### Issue 1: OpenAI Transcript Analysis Stage Failing
**Problem**: System couldn't find OpenAI API keys for transcript analysis
**Solution**: Updated edge functions to read API keys from `platform_api_keys` table where `/integrations/ai-tools` stores them

### Issue 2: Claude AI Enhancement Not Working  
**Problem**: System was looking for Claude API keys in wrong locations
**Solution**: Updated edge functions to check `platform_api_keys` table first, then fallback to other locations

## 🚀 Quick Setup Steps

### 1. Verify API Keys are Added
1. Go to `/integrations/ai-tools` in your app
2. Ensure you have added:
   - **OpenAI API Key** (for transcript analysis and article generation)
   - **Claude/Anthropic API Key** (for content enhancement)
   - **YouTube Data API Key** (for video monitoring)

### 2. Test the Fixes
1. Open your browser console (F12)
2. Copy and paste the content from `test-workflow-fixes.js`
3. Run: `testWorkflowFixes()`
4. Check that all tests pass ✅

### 3. Run Full Diagnostic
1. Copy and paste the content from `diagnostic-script.js`
2. Run: `runWorkflowDiagnostic()`
3. Review the detailed diagnostic results

## 🔍 What Was Changed

### Edge Function Updates

**File**: `supabase/functions/unified-article-generation/index.ts`

**Changes Made**:
1. **OpenAI API Key Access**: Now reads from `platform_api_keys` table with `provider = 'openai'`
2. **Claude API Key Access**: Now checks three locations in order:
   - `platform_api_keys` table with `provider = 'anthropic'` (primary)
   - `owner_config.claude_api_key` (fallback)
   - `ANTHROPIC_API_KEY` environment variable (final fallback)

### Key Benefits
- ✅ API keys from `/integrations/ai-tools` are now properly accessed
- ✅ Claude enhancement will work with keys added through the UI
- ✅ Maintains backward compatibility with existing configurations
- ✅ Better error logging for debugging

## 🧪 Testing Your Workflow

### Test 1: API Key Access
```javascript
// Should show your API keys are found
testApiKeyAccess()
```

### Test 2: YouTube Monitor
```javascript
// Should successfully monitor a test channel
testYouTubeMonitor()
```

### Test 3: Article Generation
```javascript
// Should generate an article from a test preview
testArticleGeneration()
```

### Test 4: Claude Enhancement
```javascript
// Should enhance an existing article with Claude
testClaudeEnhancement()
```

## 🔧 Troubleshooting

### If OpenAI Transcript Analysis Still Fails:
1. Check that you have an active OpenAI API key in `/integrations/ai-tools`
2. Verify the key has sufficient quota
3. Run `testApiKeyAccess()` to confirm the key is found

### If Claude Enhancement Still Doesn't Work:
1. Add a Claude/Anthropic API key in `/integrations/ai-tools`
2. Ensure the key starts with `sk-ant-`
3. Run `testClaudeEnhancement()` to verify it works

### If YouTube Monitor Fails:
1. Add a YouTube Data API v3 key in `/integrations/ai-tools`
2. Ensure the key has YouTube Data API v3 enabled
3. Check that you have active channels configured

## 📊 Expected Results

After the fixes, you should see:

### YouTube Monitor Stage:
- ✅ Successfully discovers new videos
- ✅ Extracts transcripts properly
- ✅ Creates article previews

### OpenAI Analysis Stage:
- ✅ Analyzes video transcripts
- ✅ Generates article previews
- ✅ Creates full articles from approved previews

### Claude Enhancement Stage:
- ✅ Automatically enhances generated articles
- ✅ Manual enhancement button works
- ✅ Improved content quality and structure

## 🎉 Success Indicators

When everything is working correctly:

1. **New Suggestions Tab**: Shows new article previews from monitored channels
2. **Article Generation**: Creates full articles when you approve previews
3. **Claude Enhancement**: Articles are automatically enhanced or can be manually enhanced
4. **No Error Messages**: No more "API key not found" or "enhancement failed" errors

## 📞 Support

If you still experience issues after following this guide:

1. Run the diagnostic scripts and share the console output
2. Check the Supabase edge function logs for detailed error messages
3. Verify all API keys are valid and have sufficient quota

The workflow should now be fully functional with proper API key access from your `/integrations/ai-tools` configuration! 🚀