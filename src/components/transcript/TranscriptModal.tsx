import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2, Copy, Download, X, FileText, Play } from 'lucide-react';
import { TranscriptService, TranscriptData } from '@/services/TranscriptService';
import { toast } from 'sonner';

interface TranscriptModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoId: string;
  videoTitle?: string;
  channelName?: string;
}

export const TranscriptModal: React.FC<TranscriptModalProps> = ({
  isOpen,
  onClose,
  videoId,
  videoTitle,
  channelName
}) => {
  const [transcript, setTranscript] = useState<TranscriptData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen && videoId) {
      fetchTranscript();
    }
  }, [isOpen, videoId]);

  const fetchTranscript = async () => {
    setIsLoading(true);
    try {
      const data = await TranscriptService.getTranscript(videoId);
      setTranscript(data);
    } catch (error) {
      console.error('Error fetching transcript:', error);
      toast.error('Failed to load transcript');
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = async () => {
    if (!transcript?.transcript) return;
    
    try {
      await navigator.clipboard.writeText(transcript.transcript);
      toast.success('Transcript copied to clipboard');
    } catch (error) {
      console.error('Failed to copy transcript:', error);
      toast.error('Failed to copy transcript');
    }
  };

  const downloadTranscript = () => {
    if (!transcript?.transcript) return;
    
    const blob = new Blob([transcript.transcript], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transcript-${videoId}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Transcript downloaded');
  };

  const formatTranscript = (text: string) => {
    // Split into paragraphs and format
    return text.split('\n').map((line, index) => (
      <p key={index} className="mb-2 text-slate-300 leading-relaxed">
        {line.trim()}
      </p>
    ));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] bg-slate-900 border-slate-700">
        <DialogHeader className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileText className="w-6 h-6 text-purple-400" />
            <div>
              <DialogTitle className="text-white text-lg">Video Transcript</DialogTitle>
              <div className="text-sm text-slate-400">
                {videoTitle && <div>Title: {videoTitle}</div>}
                {channelName && <div>Channel: {channelName}</div>}
                <div>Video ID: {videoId}</div>
              </div>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </Button>
        </DialogHeader>

        <div className="flex-1 overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="flex items-center gap-3">
                <Loader2 className="w-6 h-6 text-purple-400 animate-spin" />
                <span className="text-slate-300">Loading transcript...</span>
              </div>
            </div>
          ) : transcript ? (
            <div className="space-y-4">
              {/* Action buttons */}
              <div className="flex items-center gap-2 pb-4 border-b border-slate-700">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={copyToClipboard}
                  className="border-purple-400 text-purple-400 hover:bg-purple-400 hover:text-white"
                >
                  <Copy className="w-4 h-4 mr-2" />
                  Copy Transcript
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={downloadTranscript}
                  className="border-purple-400 text-purple-400 hover:bg-purple-400 hover:text-white"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(`https://www.youtube.com/watch?v=${videoId}`, '_blank')}
                  className="border-blue-400 text-blue-400 hover:bg-blue-400 hover:text-white"
                >
                  <Play className="w-4 h-4 mr-2" />
                  Watch Video
                </Button>
                <div className="ml-auto text-xs text-slate-500">
                  {transcript.transcript.length} characters
                </div>
              </div>

              {/* Transcript content */}
              <div className="overflow-y-auto max-h-96 pr-2 space-y-2">
                <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
                  {formatTranscript(transcript.transcript)}
                </div>
              </div>

              {/* Footer info */}
              <div className="text-xs text-slate-500 pt-2 border-t border-slate-700">
                Transcript generated on: {new Date(transcript.created_at).toLocaleString()}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <FileText className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-400">No transcript available for this video</p>
                <p className="text-slate-500 text-sm mt-2">
                  The transcript may not have been extracted yet or the video has no captions.
                </p>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
