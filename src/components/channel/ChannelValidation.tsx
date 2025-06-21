
import React from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle, CheckCircle, Info } from 'lucide-react';

interface ChannelValidationProps {
  channelId: string;
  showValidation: boolean;
}

export const validateChannelId = (channelId: string): { isValid: boolean; error?: string; suggestion?: string } => {
  if (!channelId.trim()) {
    return { isValid: false, error: 'Channel ID is required' };
  }

  const trimmedId = channelId.trim();

  // Check if it's a valid YouTube channel ID format (24 characters, starts with UC)
  if (!/^UC[a-zA-Z0-9_-]{22}$/.test(trimmedId)) {
    if (trimmedId.length !== 24) {
      return { 
        isValid: false, 
        error: `Channel ID must be exactly 24 characters (current: ${trimmedId.length})`,
        suggestion: 'YouTube channel IDs are always 24 characters long'
      };
    }
    
    if (!trimmedId.startsWith('UC')) {
      return { 
        isValid: false, 
        error: 'Channel ID must start with "UC"',
        suggestion: 'Valid example: UCbNIC-svDbtUOH2qsLnPQPg'
      };
    }

    if (!/^[a-zA-Z0-9_-]+$/.test(trimmedId)) {
      return { 
        isValid: false, 
        error: 'Channel ID contains invalid characters',
        suggestion: 'Only letters, numbers, hyphens, and underscores are allowed'
      };
    }
  }

  return { isValid: true };
};

const ChannelValidation: React.FC<ChannelValidationProps> = ({ channelId, showValidation }) => {
  if (!showValidation || !channelId) return null;

  const validation = validateChannelId(channelId);

  if (validation.isValid) {
    return (
      <Alert className="border-green-500/20 bg-green-500/10">
        <CheckCircle className="h-4 w-4 text-green-500" />
        <AlertDescription className="text-green-400">
          Valid YouTube channel ID format
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Alert className="border-red-500/20 bg-red-500/10">
      <AlertTriangle className="h-4 w-4 text-red-500" />
      <AlertDescription className="text-red-400">
        <div className="space-y-1">
          <p>{validation.error}</p>
          {validation.suggestion && (
            <p className="text-sm text-red-300">
              <Info className="h-3 w-3 inline mr-1" />
              {validation.suggestion}
            </p>
          )}
        </div>
      </AlertDescription>
    </Alert>
  );
};

export default ChannelValidation;
