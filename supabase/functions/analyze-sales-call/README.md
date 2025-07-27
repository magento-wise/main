# AI Sales Call Analysis Function

This Supabase Edge Function performs comprehensive AI-powered analysis of sales calls, identifying techniques, objection handling, customer sentiment, conversation flow, and key moments.

## Features

- ✅ **Sales Technique Analysis**: Identifies and scores sales techniques used
- ✅ **Objection Handling**: Analyzes how objections are addressed and resolved
- ✅ **Customer Sentiment**: Tracks sentiment progression throughout the call
- ✅ **Conversation Flow**: Evaluates call structure and talk time balance
- ✅ **Key Moments**: Identifies breakthrough moments, buying signals, and concerns
- ✅ **Overall Scoring**: Calculates comprehensive call performance score (1-10)
- ✅ **Database Integration**: Stores detailed analysis results
- ✅ **Processing Queue Integration**: Automatic workflow progression

## API Endpoint

```
POST /functions/v1/analyze-sales-call
```

## Request Format

```json
{
  "callId": "uuid-string",
  "analysisOptions": {
    "analyzeSalesTechniques": true,
    "analyzeObjectionHandling": true,
    "analyzeCustomerSentiment": true,
    "analyzeConversationFlow": true,
    "identifyKeyMoments": true
  }
}
```

### Required Fields
- `callId`: UUID of the call to analyze

### Optional Fields
- `analysisOptions`: Configuration for analysis components (all default to true)

## Response Format

### Success Response (200)
```json
{
  "success": true,
  "callId": "uuid-string",
  "analysis": {
    "overall_score": 7,
    "summary": {
      "techniques_identified": 5,
      "objections_handled": 2,
      "customer_sentiment": "positive",
      "key_moments": 3,
      "conversation_structure": 0.75
    },
    "top_techniques": [
      {
        "technique": "Open-Ended Questions",
        "score": 0.85
      },
      {
        "technique": "Active Listening", 
        "score": 0.78
      }
    ],
    "sentiment_trend": "positive"
  }
}
```

## Database Schema

### call_analyses Table
```sql
CREATE TABLE call_analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    call_id UUID REFERENCES sales_calls(id),
    overall_score INTEGER CHECK (overall_score >= 1 AND overall_score <= 10),
    sales_techniques JSONB DEFAULT '[]',
    objection_handling JSONB DEFAULT '[]',
    customer_sentiment JSONB DEFAULT '{}',
    conversation_flow JSONB DEFAULT '{}',
    key_moments JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## Analysis Components

### 1. Sales Techniques Analysis

Identifies and scores various sales techniques:

**Supported Techniques:**
- **Open-Ended Questions**: "what", "how", "why", "tell me about"
- **Active Listening**: "I understand", "I see", "that makes sense"
- **Value Proposition**: "benefit", "value", "solution", "improve"
- **Social Proof**: "other customers", "clients like you", "case study"
- **Urgency Creation**: "limited time", "special offer", "deadline"
- **Assumptive Close**: "when we start", "once you begin"
- **Trial Close**: "how does that sound", "what do you think"
- **Objection Prevention**: "you might be thinking", "common concern"

**Output Format:**
```json
{
  "technique": "Open-Ended Questions",
  "description": "Using open-ended questions to gather information",
  "timestamp": 15.5,
  "duration": 3.2,
  "effectiveness_score": 0.85,
  "context": "What challenges are you facing with your current system?",
  "speaker": "Speaker_1"
}
```

### 2. Objection Handling Analysis

Analyzes how customer objections are identified and addressed:

**Objection Types:**
- **Price Objection**: "too expensive", "budget", "cost"
- **Time Objection**: "no time", "busy", "later"
- **Authority Objection**: "need to check", "ask my boss"
- **Need Objection**: "don't need", "already have"
- **Trust Objection**: "not sure", "skeptical", "doubt"
- **Feature Objection**: "doesn't have", "missing"

**Handling Techniques:**
- **Empathy**: "I understand", "I appreciate"
- **Education**: "Let me explain", "Here's why"
- **Social Proof**: "Other clients", "Similar situation"
- **Reframing**: "What if", "Suppose"
- **Acknowledgment**: "Good point", "Valid concern"

**Output Format:**
```json
{
  "objection": "That sounds too expensive for our budget",
  "objection_type": "Price Objection",
  "timestamp": 45.2,
  "customer_concern": "expensive, budget",
  "salesperson_response": "I understand your concern about budget. Let me show you the ROI...",
  "handling_technique": "Empathy",
  "effectiveness_score": 0.75,
  "resolution_status": "resolved"
}
```

### 3. Customer Sentiment Analysis

Tracks customer sentiment throughout the conversation:

**Sentiment Indicators:**
- **Positive**: "great", "excellent", "love", "interested", "yes"
- **Negative**: "no", "not", "bad", "problem", "concerned"
- **Neutral**: "okay", "fine", "maybe", "consider"

**Output Format:**
```json
{
  "overall_sentiment": "positive",
  "sentiment_score": 0.72,
  "sentiment_progression": [
    {
      "timestamp": 30.0,
      "sentiment": "neutral",
      "score": 0.5,
      "trigger": "initial response"
    },
    {
      "timestamp": 120.5,
      "sentiment": "positive", 
      "score": 0.8,
      "trigger": "great, interested"
    }
  ],
  "key_sentiment_drivers": ["great", "interested", "solution"]
}
```

### 4. Conversation Flow Analysis

Evaluates call structure and balance:

**Metrics:**
- **Talk Time Ratio**: Salesperson vs customer speaking time
- **Question Ratio**: Questions vs statements from salesperson
- **Phase Identification**: Opening, discovery, presentation, objection handling, closing
- **Structure Score**: Overall conversation organization (0-1)

**Output Format:**
```json
{
  "structure_score": 0.78,
  "phases": [
    {
      "phase": "opening",
      "start_time": 0,
      "end_time": 30,
      "effectiveness": 0.8,
      "key_points": ["greeting", "rapport building"]
    }
  ],
  "talk_time_ratio": {
    "salesperson": 0.65,
    "customer": 0.35
  },
  "question_to_statement_ratio": 0.4
}
```

### 5. Key Moments Identification

Identifies critical moments in the conversation:

**Moment Types:**
- **Buying Signal**: "interested", "sounds good", "when can we start"
- **Objection**: "but", "however", "concerned", "problem"
- **Breakthrough**: "I see", "that makes sense", "exactly what we need"
- **Concern**: "not sure", "hesitant", "what if"
- **Decision Point**: "need to decide", "think about it", "ready to move forward"

**Output Format:**
```json
{
  "timestamp": 180.5,
  "duration": 5.2,
  "moment_type": "buying_signal",
  "description": "buying_signal detected: interested, sounds good",
  "impact_score": 0.85,
  "context": "This sounds really interesting, when can we get started?",
  "recommended_action": "Capitalize on this interest by asking for commitment or next steps"
}
```

## Scoring Algorithm

### Overall Score Calculation (1-10)
- **Sales Techniques** (30%): Average effectiveness of identified techniques
- **Objection Handling** (25%): Average effectiveness of objection responses
- **Customer Sentiment** (25%): Overall sentiment score
- **Conversation Structure** (20%): Flow and organization score

### Effectiveness Scoring Factors
- **Customer Response**: Positive/negative reactions after techniques
- **Audio Features**: Confidence, tone, energy levels from audio analysis
- **Context Relevance**: Appropriateness of technique timing
- **Resolution Success**: Whether objections were successfully addressed

## Prerequisites

This function requires:
1. Completed transcription (from `process-speech-to-text`)
2. Completed audio analysis (from `process-audio-analysis`)
3. Valid call record in database

## Processing Queue Integration

The function:
1. Updates queue status to 'processing'
2. Performs comprehensive AI analysis
3. Saves results to `call_analyses` table
4. Updates call status to 'analyzed'
5. Queues next step ('recommendations')

## Performance Considerations

- **Processing Time**: 5-15 seconds per call
- **Memory Usage**: Moderate (text processing)
- **CPU Intensive**: Pattern matching and scoring algorithms
- **Scalability**: Suitable for real-time processing

## Limitations

Current implementation uses rule-based analysis:
- **Pattern Matching**: Based on keyword detection
- **Context Understanding**: Limited semantic analysis
- **Language Support**: Optimized for English, basic Hebrew support

For production enhancement, consider:
- Advanced NLP models (BERT, GPT)
- Semantic analysis for better context understanding
- Multi-language support
- Custom sales methodology integration

## Testing

Run tests with:
```bash
deno test supabase/functions/analyze-sales-call/test.ts
```

## Deployment

Deploy with Supabase CLI:
```bash
supabase functions deploy analyze-sales-call
```

## Environment Variables

Required:
- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_ANON_KEY`: Your Supabase anon key

## Error Handling

Common error scenarios:
- Missing transcription or audio analysis data
- Invalid call ID
- Database connection issues
- Processing timeouts
- Malformed analysis options

All errors are logged with appropriate HTTP status codes and detailed messages.

## Security

- Row Level Security enforced
- Input validation and sanitization
- Secure data access patterns
- Error messages don't expose sensitive data
- Processing queue status tracking

## Integration Examples

### Basic Analysis
```javascript
const response = await fetch('/functions/v1/analyze-sales-call', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    callId: 'your-call-id'
  })
})
```

### Custom Analysis Options
```javascript
const response = await fetch('/functions/v1/analyze-sales-call', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    callId: 'your-call-id',
    analysisOptions: {
      analyzeSalesTechniques: true,
      analyzeObjectionHandling: true,
      analyzeCustomerSentiment: false,
      analyzeConversationFlow: true,
      identifyKeyMoments: true
    }
  })
})
```