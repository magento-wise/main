# Speech-to-Text Processing Function

This Supabase Edge Function processes audio files and converts them to text using OpenAI's Whisper API with speaker diarization and timestamp extraction.

## Features

- ✅ OpenAI Whisper API integration for high-quality transcription
- ✅ Speaker diarization (basic implementation)
- ✅ Word-level timestamps
- ✅ Multi-language support (Hebrew, English, Arabic, etc.)
- ✅ Retry logic with exponential backoff
- ✅ Confidence scoring
- ✅ Database integration with processing queue
- ✅ Error handling and cleanup

## API Endpoint

```
POST /functions/v1/process-speech-to-text
```

## Request Format

```json
{
  "callId": "uuid-string",
  "audioUrl": "https://example.com/audio.mp3",
  "language": "he",
  "enableSpeakerDiarization": true
}
```

### Required Fields
- `callId`: UUID of the call to process

### Optional Fields
- `audioUrl`: URL to audio file (if not provided, uses call's stored audio)
- `language`: Language code (default: "he" for Hebrew)
- `enableSpeakerDiarization`: Enable speaker detection (default: true)

## Response Format

### Success Response (200)
```json
{
  "success": true,
  "callId": "uuid-string",
  "transcription": {
    "text": "Full transcription text",
    "confidence": 0.95,
    "language": "he",
    "speakerCount": 2,
    "duration": 120.5
  }
}
```

### Error Response (400/500)
```json
{
  "error": "Error description",
  "details": "Detailed error message"
}
```

## Database Schema

### call_transcriptions Table
```sql
CREATE TABLE call_transcriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    call_id UUID REFERENCES sales_calls(id),
    transcription_text TEXT NOT NULL,
    speakers JSONB DEFAULT '[]',
    timestamps JSONB DEFAULT '[]',
    confidence_score DECIMAL(3,2),
    language_detected TEXT DEFAULT 'he',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Speakers JSON Format
```json
[
  {
    "speaker": "Speaker_1",
    "start_time": 0.0,
    "end_time": 15.5,
    "text": "Speaker 1 text segment",
    "confidence": 0.92
  },
  {
    "speaker": "Speaker_2", 
    "start_time": 15.6,
    "end_time": 30.2,
    "text": "Speaker 2 text segment",
    "confidence": 0.88
  }
]
```

### Timestamps JSON Format
```json
[
  {
    "start": 0.0,
    "end": 0.8,
    "text": "שלום"
  },
  {
    "start": 1.0,
    "end": 1.3,
    "text": "איך"
  }
]
```

## Supported Languages

- Hebrew (he)
- English (en)
- Arabic (ar)
- Spanish (es)
- French (fr)
- German (de)
- And all other languages supported by Whisper

## Speaker Diarization

The function implements basic speaker diarization using:
- Silence pattern analysis (pauses > 2 seconds indicate speaker change)
- Audio segment characteristics
- Simple alternating speaker detection

For production use, consider integrating with specialized diarization services like:
- Pyannote.audio
- Azure Cognitive Services Speaker Recognition
- AWS Transcribe Speaker Identification

## Retry Logic

- Maximum retries: 3
- Exponential backoff: 2s, 4s, 8s
- Automatic queue status updates
- Error logging and reporting

## Processing Queue Integration

The function integrates with the processing queue system:

1. Updates status to 'processing' when started
2. Updates to 'completed' on success
3. Updates to 'failed' on error with error message
4. Automatically queues next step (audio_analysis) on success

## Environment Variables

Required:
- `OPENAI_API_KEY`: Your OpenAI API key
- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_ANON_KEY`: Your Supabase anon key

## Testing

Run tests with:
```bash
deno test supabase/functions/process-speech-to-text/test.ts
```

## Deployment

Deploy with Supabase CLI:
```bash
supabase functions deploy process-speech-to-text
```

Set environment variables:
```bash
supabase secrets set OPENAI_API_KEY=your_openai_api_key
```

## Performance Considerations

- Audio file size affects processing time
- Whisper API has rate limits
- Consider implementing queue prioritization
- Monitor API usage and costs

## Error Handling

Common error scenarios:
- Invalid call ID
- Missing audio file
- OpenAI API errors
- Network timeouts
- Database connection issues
- Audio format incompatibility

All errors are logged and reported with appropriate HTTP status codes.

## Security

- API keys stored as environment variables
- Row Level Security enforced
- Audio files accessed securely
- Input validation and sanitization
- Error messages don't expose sensitive data