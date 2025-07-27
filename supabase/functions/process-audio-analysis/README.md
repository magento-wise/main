# Advanced Audio Analysis Function

This Supabase Edge Function performs comprehensive audio analysis including tone analysis, emotion detection, speech rate measurement, energy level tracking, and voice quality assessment.

## Features

- ✅ **Tone Analysis**: Analyzes confidence, enthusiasm, professionalism for salesperson and engagement, satisfaction for customer
- ✅ **Emotion Detection**: Identifies emotions (confidence, anxiety, enthusiasm, frustration) with timestamps
- ✅ **Speech Rate Analysis**: Calculates words per minute and speaking patterns
- ✅ **Energy Level Tracking**: Monitors energy levels throughout the conversation
- ✅ **Pause Analysis**: Analyzes silence patterns and speaker transitions
- ✅ **Voice Quality Assessment**: Evaluates clarity, volume consistency, and pitch variation
- ✅ **Database Integration**: Stores results in structured format
- ✅ **Processing Queue Integration**: Automatic workflow progression

## API Endpoint

```
POST /functions/v1/process-audio-analysis
```

## Request Format

```json
{
  "callId": "uuid-string",
  "audioUrl": "https://example.com/audio.mp3",
  "analysisOptions": {
    "analyzeTone": true,
    "analyzeEmotions": true,
    "analyzeSpeechRate": true,
    "analyzeEnergyLevels": true,
    "analyzePauses": true
  }
}
```

### Required Fields
- `callId`: UUID of the call to analyze

### Optional Fields
- `audioUrl`: URL to audio file (uses stored audio if not provided)
- `analysisOptions`: Configuration for analysis components (all default to true)

## Response Format

### Success Response (200)
```json
{
  "success": true,
  "callId": "uuid-string",
  "analysis": {
    "tone_summary": {
      "salesperson_confidence": 0.85,
      "customer_engagement": 0.72,
      "overall_energy": 0.68
    },
    "emotion_summary": {
      "dominant_emotions": ["confidence", "enthusiasm", "neutral"],
      "emotion_changes": 5,
      "avg_intensity": 0.73
    },
    "speech_metrics": {
      "speech_rate": 145.2,
      "pause_count": 8,
      "avg_pause_duration": 1.2
    }
  }
}
```

## Database Schema

### audio_features Table
```sql
CREATE TABLE audio_features (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    call_id UUID REFERENCES sales_calls(id),
    tone_analysis JSONB DEFAULT '{}',
    emotion_detection JSONB DEFAULT '[]',
    speech_rate DECIMAL(5,2),
    energy_levels JSONB DEFAULT '[]',
    pause_analysis JSONB DEFAULT '{}',
    voice_quality JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## Analysis Components

### 1. Tone Analysis
Analyzes communication tone for both speakers:

**Salesperson Metrics:**
- `confidence`: Level of certainty and assurance (0-1)
- `enthusiasm`: Energy and excitement level (0-1)
- `professionalism`: Professional communication style (0-1)
- `clarity`: Speech clarity and articulation (0-1)
- `pace`: Speaking pace appropriateness (0-1)

**Customer Metrics:**
- `engagement`: Level of participation and interest (0-1)
- `satisfaction`: Satisfaction with the conversation (0-1)
- `interest`: Interest in the product/service (0-1)
- `concern`: Level of concerns or objections (0-1)
- `receptiveness`: Openness to suggestions (0-1)

### 2. Emotion Detection
Identifies emotions throughout the conversation:

```json
{
  "timestamp": 15.5,
  "duration": 3.2,
  "speaker": "Speaker_1",
  "emotions": {
    "confidence": 0.8,
    "anxiety": 0.1,
    "enthusiasm": 0.7,
    "frustration": 0.0,
    "neutral": 0.2
  },
  "dominant_emotion": "confidence",
  "intensity": 0.8
}
```

### 3. Speech Rate Analysis
- Calculates words per minute (WPM)
- Analyzes speaking pace consistency
- Identifies rapid or slow speech patterns

### 4. Energy Level Tracking
Monitors energy levels in time windows:

```json
{
  "timestamp": 30,
  "salesperson_energy": 0.75,
  "customer_energy": 0.60
}
```

### 5. Pause Analysis
Analyzes silence patterns:

```json
{
  "total_pauses": 12,
  "avg_pause_duration": 1.8,
  "longest_pause": 4.2,
  "pause_distribution": [
    {
      "timestamp": 25.5,
      "duration": 2.1,
      "speaker_before": "Speaker_1",
      "speaker_after": "Speaker_2"
    }
  ]
}
```

### 6. Voice Quality Assessment
Evaluates technical voice characteristics:

```json
{
  "salesperson": {
    "clarity": 0.85,
    "volume_consistency": 0.78,
    "pitch_variation": 0.65,
    "speaking_rate_consistency": 0.82
  },
  "customer": {
    "clarity": 0.72,
    "volume_consistency": 0.68,
    "pitch_variation": 0.58,
    "speaking_rate_consistency": 0.75
  }
}
```

## Analysis Algorithms

### Tone Analysis
- **Text Pattern Analysis**: Identifies positive/negative language patterns
- **Question Detection**: Analyzes questioning techniques
- **Confidence Indicators**: Detects certainty markers in speech
- **Engagement Metrics**: Measures customer participation levels

### Emotion Detection
- **Keyword Pattern Matching**: Maps words to emotional states
- **Context Analysis**: Considers surrounding text for accuracy
- **Temporal Tracking**: Monitors emotion changes over time
- **Intensity Scoring**: Measures emotional strength

### Energy Level Analysis
- **Segment Length Analysis**: Longer segments indicate higher energy
- **Word Density**: More words per time unit = higher energy
- **Speaker Alternation**: Rapid exchanges indicate engagement
- **Pause Patterns**: Short pauses suggest high energy

## Prerequisites

This function requires:
1. Completed transcription (from `process-speech-to-text`)
2. Valid call record in database
3. Audio file accessible via URL

## Processing Queue Integration

The function:
1. Updates queue status to 'processing'
2. Performs comprehensive audio analysis
3. Saves results to `audio_features` table
4. Updates call status to 'audio_analyzed'
5. Queues next step ('ai_analysis')

## Performance Considerations

- **Processing Time**: 10-30 seconds per minute of audio
- **Memory Usage**: Moderate (audio buffering required)
- **CPU Intensive**: Complex pattern analysis algorithms
- **Scalability**: Consider queue prioritization for high volume

## Limitations

Current implementation uses simplified algorithms:
- **Speaker Diarization**: Basic alternating pattern detection
- **Emotion Recognition**: Text-based pattern matching
- **Audio Processing**: Limited frequency/amplitude analysis

For production, consider integrating:
- Specialized emotion recognition APIs
- Advanced audio processing libraries
- Machine learning models for tone analysis

## Testing

Run tests with:
```bash
deno test supabase/functions/process-audio-analysis/test.ts
```

## Deployment

Deploy with Supabase CLI:
```bash
supabase functions deploy process-audio-analysis
```

## Environment Variables

Required:
- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_ANON_KEY`: Your Supabase anon key

## Error Handling

Common error scenarios:
- Missing transcription data
- Invalid call ID
- Audio file access issues
- Database connection problems
- Processing timeouts

All errors are logged with appropriate HTTP status codes and detailed messages.

## Security

- Row Level Security enforced
- Secure audio file access
- Input validation and sanitization
- Error messages don't expose sensitive data
- Processing queue status tracking