# Sales Call Recommendations Generator

This Supabase Edge Function generates personalized, actionable recommendations for sales improvement based on comprehensive call analysis.

## Features

- ✅ **Personalized Recommendations**: 3-5 specific recommendations based on call performance
- ✅ **Priority Ranking**: High/Medium/Low priority with impact scoring
- ✅ **Actionable Steps**: Concrete steps for improvement
- ✅ **Phrase Improvements**: Better alternatives for specific phrases used
- ✅ **Context-Aware**: Uses examples from the actual call
- ✅ **Multi-Category Analysis**: Covers techniques, objections, sentiment, flow, and key moments
- ✅ **Database Integration**: Stores recommendations for tracking progress

## API Endpoint

```
POST /functions/v1/generate-recommendations
```

## Request Format

```json
{
  "callId": "uuid-string",
  "maxRecommendations": 5,
  "focusAreas": ["technique", "objection_handling", "communication"]
}
```

### Required Fields
- `callId`: UUID of the analyzed call

### Optional Fields
- `maxRecommendations`: Maximum number of recommendations (default: 5)
- `focusAreas`: Array of categories to focus on (default: all categories)

## Response Format

### Success Response (200)
```json
{
  "success": true,
  "callId": "uuid-string",
  "recommendations": {
    "total_count": 4,
    "high_priority": 2,
    "improvement_areas": ["Talk Time Balance", "Price Objection Handling"],
    "top_recommendations": [
      {
        "title": "Balance Talk Time - Listen More",
        "category": "communication",
        "priority": "high",
        "impact_score": 0.8
      }
    ],
    "suggested_phrases_count": 3
  }
}
```

## Recommendation Categories

### 1. Technique Recommendations
- **Missing Techniques**: Identifies unused sales techniques
- **Technique Improvements**: Enhances effectiveness of used techniques
- **Best Practice Guidance**: Provides specific implementation steps

### 2. Objection Handling
- **Unresolved Objections**: Addresses objections that weren't properly handled
- **Better Response Strategies**: Improved approaches for common objections
- **Proactive Prevention**: Techniques to prevent objections before they arise

### 3. Communication Improvements
- **Talk Time Balance**: Optimizes salesperson vs customer speaking time
- **Sentiment Recovery**: Addresses points where customer sentiment dropped
- **Engagement Enhancement**: Improves overall customer engagement

### 4. Discovery Enhancements
- **Question Techniques**: Increases use of open-ended questions
- **Information Gathering**: Better discovery processes
- **Needs Assessment**: Improved understanding of customer needs

### 5. Closing Optimization
- **Buying Signal Recognition**: Capitalizes on customer interest
- **Assumptive Closing**: Uses assumptive language effectively
- **Next Steps**: Clear progression toward commitment

## Recommendation Structure

Each recommendation includes:

```json
{
  "id": "unique-recommendation-id",
  "title": "Clear, actionable title",
  "description": "Detailed explanation of the issue",
  "priority": "high|medium|low",
  "category": "technique|objection_handling|communication|closing|discovery",
  "specific_example": "Example from the actual call",
  "suggested_improvement": "What to do differently",
  "impact_score": 0.85,
  "actionable_steps": [
    "Specific step 1",
    "Specific step 2",
    "Specific step 3"
  ],
  "related_timestamp": 120.5
}
```

## Phrase Improvements

Provides specific phrase alternatives:

```json
{
  "context": "Price Objection Response",
  "current_phrase": "It's actually a good price",
  "suggested_phrase": "I understand budget is important. Let me show you how this investment typically pays for itself within 6 months.",
  "reason": "Acknowledges concern and reframes around ROI"
}
```

## Analysis Areas

### Sales Techniques Analysis
- Identifies missing or underperforming techniques
- Provides specific implementation guidance
- Suggests better timing and context

### Objection Handling Analysis
- **Price Objections**: ROI-focused responses
- **Time Objections**: Urgency and efficiency arguments
- **Authority Objections**: Stakeholder engagement strategies
- **Need Objections**: Value demonstration techniques
- **Trust Objections**: Credibility building approaches

### Sentiment Analysis
- Identifies sentiment drop points
- Provides recovery strategies
- Suggests engagement improvements

### Conversation Flow Analysis
- **Talk Time Optimization**: Ideal 60-65% salesperson talk time
- **Question Ratio**: Minimum 30% questions to statements
- **Structure Improvement**: Clear call phases and transitions

### Key Moments Analysis
- **Buying Signals**: Recognition and capitalization strategies
- **Breakthrough Moments**: Building momentum techniques
- **Decision Points**: Guidance toward commitment

## Priority Scoring

### High Priority (Impact Score > 0.7)
- Critical issues affecting call outcome
- Unresolved objections
- Poor sentiment management
- Missed buying signals

### Medium Priority (Impact Score 0.4-0.7)
- Technique improvements
- Flow optimization
- Communication enhancements

### Low Priority (Impact Score < 0.4)
- Minor technique adjustments
- Style improvements
- Advanced techniques

## Database Schema

### call_recommendations Table
```sql
CREATE TABLE call_recommendations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    call_id UUID REFERENCES sales_calls(id),
    analysis_id UUID REFERENCES call_analyses(id),
    recommendations JSONB NOT NULL DEFAULT '[]',
    priority_order INTEGER[],
    improvement_areas JSONB DEFAULT '[]',
    suggested_phrases JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## Prerequisites

This function requires:
1. Completed call transcription
2. Completed audio analysis
3. Completed AI analysis
4. Valid call record in database

## Processing Queue Integration

The function:
1. Updates queue status to 'processing'
2. Generates personalized recommendations
3. Saves results to `call_recommendations` table
4. Updates call status to 'completed'
5. Marks processing as completed

## Recommendation Algorithms

### Missing Technique Detection
```javascript
const expectedTechniques = [
  'Open-Ended Questions',
  'Active Listening', 
  'Value Proposition',
  'Social Proof',
  'Trial Close'
]

const usedTechniques = techniques.map(t => t.technique)
const missingTechniques = expectedTechniques.filter(t => !usedTechniques.includes(t))
```

### Effectiveness Scoring
```javascript
const effectiveness = baseScore + 
  (customerResponseScore * 0.3) + 
  (audioFeaturesScore * 0.2) + 
  (contextRelevanceScore * 0.2)
```

### Priority Calculation
```javascript
const priority = effectiveness < 0.3 ? 'high' : 
                effectiveness < 0.6 ? 'medium' : 'low'
```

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

## Environment Variables

Required:
- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_ANON_KEY`: Your Supabase anon key

## Error Handling

Common error scenarios:
- Missing analysis data
- Invalid call ID
- Database connection issues
- Processing timeouts
- Malformed request options

## Performance Considerations

- **Processing Time**: 2-5 seconds per call
- **Memory Usage**: Low (text processing only)
- **Scalability**: Suitable for real-time generation
- **Caching**: Results cached in database

## Integration Examples

### Basic Recommendations
```javascript
const response = await fetch('/functions/v1/generate-recommendations', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    callId: 'your-call-id'
  })
})
```

### Focused Recommendations
```javascript
const response = await fetch('/functions/v1/generate-recommendations', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    callId: 'your-call-id',
    maxRecommendations: 3,
    focusAreas: ['objection_handling', 'closing']
  })
})
```

## Security

- Row Level Security enforced
- Input validation and sanitization
- Secure data access patterns
- Error messages don't expose sensitive data
- Processing queue status tracking

## Future Enhancements

- Machine learning-based recommendation scoring
- Industry-specific recommendation templates
- A/B testing for recommendation effectiveness
- Integration with CRM systems for progress tracking
- Personalized coaching plans based on recommendation history