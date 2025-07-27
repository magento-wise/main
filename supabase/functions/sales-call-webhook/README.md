# Sales Call Webhook Function

This Supabase Edge Function handles incoming webhooks with sales call audio recordings.

## Features

- ✅ Validates audio file formats (MP3, WAV, M4A, AAC, OGG)
- ✅ Enforces file size limits (100MB max)
- ✅ Securely stores audio files in Supabase Storage
- ✅ Creates database records with metadata
- ✅ Adds calls to processing queue for analysis
- ✅ Implements proper error handling and cleanup
- ✅ Row Level Security (RLS) compliance

## API Endpoint

```
POST /functions/v1/sales-call-webhook
```

## Request Format

```json
{
  "call_id": "unique-call-identifier",
  "caller_number": "+1234567890",
  "callee_number": "+0987654321",
  "duration": 120,
  "recording_url": "https://your-pbx.com/recordings/call123.mp3",
  "call_direction": "inbound",
  "agent_id": "agent123",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### Required Fields
- `call_id`: Unique identifier for the call
- `caller_number`: Phone number of the caller
- `callee_number`: Phone number of the callee
- `duration`: Call duration in seconds
- `recording_url`: URL to download the audio file
- `call_direction`: Either "inbound" or "outbound"
- `agent_id`: UUID of the agent/salesperson
- `timestamp`: ISO timestamp of the call

## Response Format

### Success Response (200)
```json
{
  "success": true,
  "callId": "uuid-string",
  "message": "Audio file received and stored successfully",
  "data": {
    "callId": "uuid-string",
    "status": "uploaded",
    "audioUrl": "https://storage-url/path/to/file.mp3",
    "filename": "call-recording.mp3",
    "size": 1024000,
    "createdAt": "2024-01-15T10:30:00Z"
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

## Validation Rules

### Audio Format
- Allowed formats: MP3, WAV, M4A, AAC, OGG
- Case-insensitive validation

### File Size
- Maximum size: 100MB
- Validated both from metadata and actual download

### Sales Person
- Must be valid UUID
- Must exist in auth.users table

## Storage Structure

Audio files are stored in the `audio-files` bucket with the following structure:
```
audio-files/
  └── {salesPersonId}/
      └── {filename}
```

## Processing Queue

Successfully uploaded calls are automatically added to the processing queue with:
- `processing_step`: "transcription"
- `status`: "pending"
- `priority`: 5

## Security

- CORS headers configured for cross-origin requests
- Row Level Security policies enforce data access
- File cleanup on database errors
- Input validation and sanitization

## Testing

Run tests with:
```bash
deno test supabase/functions/sales-call-webhook/test.ts
```

## Deployment

Deploy with Supabase CLI:
```bash
supabase functions deploy sales-call-webhook
```

## Environment Variables

Required environment variables:
- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_ANON_KEY`: Your Supabase anon key

## Error Handling

The function handles various error scenarios:
- Invalid request format
- Missing required fields
- Invalid audio formats
- File size violations
- Network errors during download
- Storage upload failures
- Database insertion errors

All errors include appropriate HTTP status codes and descriptive messages.