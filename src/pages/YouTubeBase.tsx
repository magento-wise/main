import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, FileText, Youtube, Copy, Check } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { extractTranscript as extractTranscriptAPI } from '@/api/transcript-extract';

interface TranscriptResponse {
  success: boolean;
  transcript?: string;
  error?: string;
  video_id?: string;
  transcript_length?: number;
  source?: string;
  language?: string;
  confidence?: number;
}

export default function YouTubeBase() {
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [transcript, setTranscript] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const { user } = useAuth();

  const extractVideoId = (url: string): string | null => {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
      /youtube\.com\/watch\?.*v=([^&\n?#]+)/,
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }
    return null;
  };

  const extractTranscript = async () => {
    if (!url.trim()) {
      setError('Please enter a YouTube URL');
      return;
    }

    const videoId = extractVideoId(url);
    if (!videoId) {
      setError('Invalid YouTube URL. Please enter a valid YouTube video URL.');
      return;
    }

    setIsLoading(true);
    setError('');
    setTranscript('');

    try {
      // Call the transcript extraction service
      const data = await extractTranscriptAPI({
        video_id: videoId,
        user_id: user?.id || '',
      });

      if (data.success && data.transcript) {
        setTranscript(data.transcript);
        console.log('✅ Transcript extracted successfully:', {
          video_id: data.video_id,
          length: data.transcript_length,
          source: data.source,
          language: data.language,
          confidence: data.confidence,
        });
      } else {
        setError(data.error || 'Failed to extract transcript');
      }
    } catch (err) {
      console.error('❌ Error extracting transcript:', err);
      setError('Failed to connect to transcript service. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = async () => {
    if (transcript) {
      try {
        await navigator.clipboard.writeText(transcript);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (err) {
        console.error('Failed to copy transcript:', err);
      }
    }
  };

  const clearForm = () => {
    setUrl('');
    setTranscript('');
    setError('');
    setCopied(false);
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">YouTube Transcript Base</h1>
        <p className="text-gray-600">
          Extract real transcripts from YouTube videos using our advanced transcript service.
        </p>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Youtube className="w-5 h-5 text-red-600" />
            Video URL Input
          </CardTitle>
          <CardDescription>
            Enter a YouTube video URL to extract the full transcript
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="flex-1"
              disabled={isLoading}
            />
            <Button 
              onClick={extractTranscript} 
              disabled={isLoading || !url.trim()}
              className="min-w-[120px]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Extracting...
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4 mr-2" />
                  Extract
                </>
              )}
            </Button>
            <Button 
              variant="outline" 
              onClick={clearForm}
              disabled={isLoading}
            >
              Clear
            </Button>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {transcript && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                Extracted Transcript
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={copyToClipboard}
                className="flex items-center gap-2"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Copy
                  </>
                )}
              </Button>
            </div>
            <CardDescription>
              Real transcript extracted from the video content
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              value={transcript}
              readOnly
              className="min-h-[400px] font-mono text-sm"
              placeholder="Transcript will appear here..."
            />
            <div className="mt-4 text-sm text-gray-500">
              <p>Character count: {transcript.length}</p>
              <p>Word count: {transcript.split(/\s+/).length}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {!transcript && !isLoading && !error && (
        <Card className="bg-gray-50">
          <CardContent className="pt-6">
            <div className="text-center text-gray-500">
              <Youtube className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <p className="text-lg font-medium mb-2">Ready to Extract Transcripts</p>
              <p>Enter a YouTube URL above to get started with real transcript extraction.</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
