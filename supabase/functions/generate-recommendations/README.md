# Generate Recommendations Function

This Supabase Edge Function generates personalized recommendations for sales calls based on AI analysis results.

## Features

- Generates 3-5 specific recommendations per call
- Includes examples from the current call
- Ranks recommendations by priority and impact score
- Provides actionable steps for improvement
- Suggests better phrases and techniques
- Covers multiple categories: technique, objection_handling, communication, closing, discovery

## API

### Endpoint
```
POST /functions/v1/generate-recommendations
```

### Request Body
```json
{
  "callId": "uuid",
  "analysisId": "uuid (optional)",
  "focusAreas": ["technique", "objection_handling"] // optional
}
```

### Response
```json
{
  "success": true,
  "callId": "uuid",
  "recommendations": [
    {
      "id": "rec_123",
      "title": "Improve Opening Technique",
      "description": "Your call opening could be more engaging",
      "priority": "high",
      "category": "technique",
      "specific_example": "Hello, I'm calling from...",
      "suggested_improvement": "Try asking permission first: 'Is this a good time for a brief call?'",
      "impact_score": 0.8,
      "actionable_steps": [
        "Ask for permission before starting your pitch",
        "Use the customer's name early in the conversation",
        "Reference something specific about their company"
      ],
      "related_timestamp": 15.5
    }
  ],
  "summary": {
    "total_recommendations": 4,
    "high_priority": 2,
    "medium_priority": 1,
    "low_priority": 1,
    "categories": ["technique", "objection_handling"],
    "avg_impact_score": 0.75
  }
}
```

## Prerequisites

The function requires:
1. Call analysis data (from `analyze-sales-call` function)
2. Call transcription data (from `process-speech-to-text` function)

## Database Tables

### call_recommendations
```sql
CREATE TABLE call_recommendations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    call_id UUID REFERENCES sales_calls(id) ON DELETE CASCADE,
    analysis_id UUID REFERENCES call_analyses(id) ON DELETE CASCADE,
    recommendations JSONB NOT NULL DEFAULT '[]',
    priority_order INTEGER[],
    improvement_areas JSONB DEFAULT '[]',
    suggested_phrases JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## Recommendation Categories

- **technique**: Sales methodology and approach
- **objection_handling**: Dealing with customer concerns
- **communication**: Listening, rapport, engagement
- **closing**: Moving toward commitment
- **discovery**: Understanding customer needs

## Priority Levels

- **high**: Critical improvements with high impact
- **medium**: Important improvements with moderate impact  
- **low**: Nice-to-have improvements or reinforcement

## Testing

Run tests with:
```bash
deno test supabase/functions/generate-recommendations/test.ts
```

## Deployment

Deploy with Supabase CLI:
```bash
supabase functions deploy generate-recommendations
```