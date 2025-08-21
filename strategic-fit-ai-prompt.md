# Strategic Fit AI Prompt Implementation

## Overview
The Strategic Fit AI Prompt analyzes video transcripts to determine how well they align with the user's content strategy and provides actionable insights for content creation.

## AI Prompt Structure

### Input Parameters
```json
{
  "transcript": "Video transcript text...",
  "userStrategy": {
    "targetGeography": "User's geographic focus areas",
    "seoKeywords": ["keyword1", "keyword2", "keyword3"],
    "contentThemes": ["theme1", "theme2", "theme3"],
    "targetAudience": "User's target demographic description",
    "contentGoals": ["goal1", "goal2", "goal3"]
  }
}
```

### AI Analysis Prompt
```
Analyze why this video transcript aligns with the user's content strategy:

TARGET GEOGRAPHY: [user's geo settings]
SEO FOCUS AREAS: [user's SEO keywords]
CONTENT THEMES: [user's strategy preferences]
AUDIENCE TARGETING: [user's target demographic]

VIDEO TRANSCRIPT:
[transcript content]

Please provide:

1. GEOGRAPHIC RELEVANCE (1-10 score)
   - How well does this content match the user's target geography?
   - Consider location mentions, regional topics, local relevance

2. SEO OPPORTUNITY RATING (1-10 score)
   - How well does this content align with the user's SEO keywords?
   - Identify keyword density and optimization potential

3. STRATEGIC FIT EXPLANATION (2-3 sentences)
   - Why this content supports the user's goals
   - How it matches their target audience
   - What makes it valuable for their strategy

4. KEY TOPICS/KEYWORDS IDENTIFIED
   - List 3-5 main topics covered
   - Identify 5-10 relevant keywords for SEO
   - Note any trending or high-value terms

5. CONTENT OPPORTUNITIES
   - Specific article angles to pursue
   - Related content ideas
   - Cross-linking opportunities

Return the analysis in JSON format:
{
  "geographicRelevance": 8,
  "seoOpportunityRating": 7,
  "strategicFit": "This content directly addresses [specific aspect] that aligns with your target audience of [demographic]. The discussion of [topic] provides excellent SEO opportunities for your focus keywords.",
  "keyTopics": ["topic1", "topic2", "topic3"],
  "keywords": ["keyword1", "keyword2", "keyword3"],
  "contentOpportunities": ["opportunity1", "opportunity2"]
}
```

## Implementation in Edge Function

### 1. Create Strategic Analysis Function
```typescript
// supabase/functions/analyze-strategic-fit/index.ts

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { transcript, userId } = await req.json()
    
    // Get user's strategy settings
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    )
    
    const { data: customer } = await supabase
      .from('customers')
      .select('strategy_settings')
      .eq('user_id', userId)
      .single()
    
    const strategy = customer?.strategy_settings || {}
    
    // Build AI prompt
    const prompt = buildStrategicFitPrompt(transcript, strategy)
    
    // Call OpenAI for analysis
    const analysis = await analyzeWithOpenAI(prompt)
    
    return new Response(
      JSON.stringify({ analysis }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

function buildStrategicFitPrompt(transcript: string, strategy: any) {
  return `
Analyze why this video transcript aligns with the user's content strategy:

TARGET GEOGRAPHY: ${strategy.targetGeography || 'Not specified'}
SEO FOCUS AREAS: ${strategy.seoKeywords?.join(', ') || 'Not specified'}
CONTENT THEMES: ${strategy.contentThemes?.join(', ') || 'Not specified'}
AUDIENCE TARGETING: ${strategy.targetAudience || 'Not specified'}

VIDEO TRANSCRIPT:
${transcript}

Please provide a comprehensive analysis including:
1. Geographic relevance (1-10 score)
2. SEO opportunity rating (1-10 score)  
3. Strategic fit explanation (2-3 sentences)
4. Key topics/keywords identified
5. Content opportunities

Return in JSON format.
`
}

async function analyzeWithOpenAI(prompt: string) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: 'You are an expert content strategist who analyzes video transcripts for strategic fit and SEO opportunities.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 1000
    })
  })
  
  const data = await response.json()
  return JSON.parse(data.choices[0].message.content)
}
```

### 2. Integration with Article Preview Generation
```typescript
// In youtube-monitor function, when creating article previews

// After extracting transcript
const strategicAnalysis = await supabase.functions.invoke('analyze-strategic-fit', {
  body: { 
    transcript: transcriptText,
    userId: user.id 
  }
})

// Store strategic analysis in article_previews
const { error } = await supabase
  .from('article_previews')
  .insert({
    video_id: videoId,
    user_id: user.id,
    summary: summary,
    strategic_value: JSON.stringify(strategicAnalysis.data.analysis),
    status: 'pending'
  })
```

## Database Schema Updates

### 1. Enhanced Strategic Value Storage
```sql
-- Add strategic analysis columns to article_previews
ALTER TABLE article_previews 
ADD COLUMN IF NOT EXISTS geographic_relevance_score integer,
ADD COLUMN IF NOT EXISTS seo_opportunity_score integer,
ADD COLUMN IF NOT EXISTS key_topics text[],
ADD COLUMN IF NOT EXISTS identified_keywords text[],
ADD COLUMN IF NOT EXISTS content_opportunities text[];

-- Create indexes for strategic analysis queries
CREATE INDEX IF NOT EXISTS idx_article_previews_geo_score ON article_previews(geographic_relevance_score);
CREATE INDEX IF NOT EXISTS idx_article_previews_seo_score ON article_previews(seo_opportunity_score);
```

### 2. Strategy Settings Schema
```sql
-- Ensure customers table has strategy_settings column
ALTER TABLE customers 
ADD COLUMN IF NOT EXISTS strategy_settings jsonb DEFAULT '{}';

-- Create index for strategy queries
CREATE INDEX IF NOT EXISTS idx_customers_strategy ON customers USING GIN (strategy_settings);
```

## Frontend Integration

### 1. Strategy Settings Component
```typescript
// src/components/strategy/StrategySettings.tsx
interface StrategySettings {
  targetGeography: string;
  seoKeywords: string[];
  contentThemes: string[];
  targetAudience: string;
  contentGoals: string[];
}

const StrategySettings: React.FC = () => {
  const [strategy, setStrategy] = useState<StrategySettings>({
    targetGeography: '',
    seoKeywords: [],
    contentThemes: [],
    targetAudience: '',
    contentGoals: []
  })

  const saveStrategy = async () => {
    const { error } = await supabase
      .from('customers')
      .update({ strategy_settings: strategy })
      .eq('user_id', user.id)
    
    if (!error) {
      toast({
        title: "Strategy Updated",
        description: "Your content strategy has been saved successfully."
      })
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <label>Target Geography</label>
        <input 
          value={strategy.targetGeography}
          onChange={(e) => setStrategy(prev => ({ ...prev, targetGeography: e.target.value }))}
          placeholder="e.g., United States, California, Tech hubs"
        />
      </div>
      
      <div>
        <label>SEO Keywords</label>
        <input 
          value={strategy.seoKeywords.join(', ')}
          onChange={(e) => setStrategy(prev => ({ 
            ...prev, 
            seoKeywords: e.target.value.split(',').map(k => k.trim()) 
          }))}
          placeholder="keyword1, keyword2, keyword3"
        />
      </div>
      
      {/* Add more strategy fields */}
      
      <Button onClick={saveStrategy}>Save Strategy</Button>
    </div>
  )
}
```

### 2. Enhanced New Suggestions Display
```typescript
// In NewSuggestionsTab.tsx, display strategic analysis

const renderStrategicFit = (suggestion: SuggestionCard) => {
  const analysis = suggestion.strategicFit
  
  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <span className="text-sm text-purple-200">Geographic Relevance:</span>
        <Badge className={`${getScoreColor(analysis.geographicRelevance)}`}>
          {analysis.geographicRelevance}/10
        </Badge>
      </div>
      
      <div className="flex justify-between items-center">
        <span className="text-sm text-purple-200">SEO Opportunity:</span>
        <Badge className={`${getScoreColor(analysis.seoOpportunityRating)}`}>
          {analysis.seoOpportunityRating}/10
        </Badge>
      </div>
      
      <p className="text-sm text-foreground/90">
        {analysis.strategicFit}
      </p>
      
      {analysis.keyTopics && (
        <div>
          <span className="text-sm text-purple-200">Key Topics:</span>
          <div className="flex flex-wrap gap-1 mt-1">
            {analysis.keyTopics.map((topic, index) => (
              <Badge key={index} variant="secondary" className="text-xs">
                {topic}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
```

## Usage Instructions

### 1. Set Up Strategy Settings
1. Navigate to `/strategy` page
2. Configure your target geography, SEO keywords, content themes, and audience
3. Save your strategy settings

### 2. Monitor New Suggestions
1. Go to `/dashboard` 
2. View the "New Suggestions" section
3. Each card shows strategic fit analysis
4. Click "Generate Full Article" for high-scoring suggestions
5. Click "X" to reject low-scoring suggestions

### 3. AI Analysis Process
1. When new videos are detected, transcripts are extracted
2. AI analyzes strategic fit using your settings
3. Suggestions are ranked by relevance scores
4. High-scoring content appears in your suggestions queue

## Benefits

- **Data-Driven Decisions**: AI analysis helps prioritize content
- **Strategy Alignment**: Ensures content matches your goals
- **SEO Optimization**: Identifies keyword opportunities
- **Geographic Targeting**: Focuses on your target markets
- **Audience Relevance**: Matches your target demographic

This implementation provides a comprehensive system for analyzing and prioritizing content suggestions based on your strategic goals.
