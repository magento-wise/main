
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { WordPressAuthValidator } from '../WordPressAuthValidator';

interface ValidatorTabProps {
  wordpressUrl: string;
  username: string;
  password: string;
  onValidationComplete?: (results: any[]) => void;
}

export const ValidatorTab: React.FC<ValidatorTabProps> = ({
  wordpressUrl,
  username,
  password,
  onValidationComplete
}) => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white">Authentication Validator</CardTitle>
      </CardHeader>
      <CardContent>
        <WordPressAuthValidator
          wordpressUrl={wordpressUrl}
          username={username}
          password={password}
          onValidationComplete={(results) => {
            const success = results.some(r => r.success && r.method.includes('Authentication'));
            onValidationComplete?.(results);
          }}
        />
      </CardContent>
    </Card>
  );
};
