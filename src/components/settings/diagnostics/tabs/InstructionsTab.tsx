
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle, FileText } from 'lucide-react';
import { generateSetupInstructions } from '../utils/setupInstructions';

interface InstructionsTabProps {
  onGenerateSetupInstructions?: () => void;
}

export const InstructionsTab: React.FC<InstructionsTabProps> = ({
  onGenerateSetupInstructions
}) => {
  const handleGenerateInstructions = () => {
    if (onGenerateSetupInstructions) {
      onGenerateSetupInstructions();
    } else {
      // Default implementation - download as text file
      const instructions = generateSetupInstructions();
      const blob = new Blob([instructions], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'wordpress-setup-instructions.txt';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <span>WordPress Setup Instructions</span>
          <Button
            onClick={handleGenerateInstructions}
            variant="outline"
            size="sm"
            className="border-green-500/20 text-green-400 hover:bg-green-500/10"
          >
            <FileText className="w-4 h-4 mr-2" />
            Download Instructions
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4 text-gray-300">
          <Alert className="bg-blue-500/10 border-blue-500/20">
            <AlertTriangle className="h-4 w-4 text-blue-400" />
            <AlertDescription className="text-blue-300">
              <div className="font-semibold mb-2">Quick Setup Steps:</div>
              <ol className="text-sm space-y-1 list-decimal list-inside">
                <li>Install the "JSON Basic Authentication" plugin</li>
                <li>Activate the plugin in your WordPress admin</li>
                <li>Verify your WordPress credentials</li>
                <li>Test the connection using our validator</li>
              </ol>
            </AlertDescription>
          </Alert>

          <div>
            <h4 className="text-white font-medium mb-2">Plugin Installation:</h4>
            <div className="bg-black/20 p-3 rounded text-sm font-mono">
              1. Download: https://github.com/WP-API/Basic-Auth<br/>
              2. Upload to: /wp-content/plugins/<br/>
              3. Activate in WordPress admin
            </div>
          </div>

          <div>
            <h4 className="text-white font-medium mb-2">Alternative Methods:</h4>
            <ul className="text-sm space-y-1 list-disc list-inside">
              <li>Use Application Passwords (WordPress 5.6+)</li>
              <li>Configure JWT authentication</li>
              <li>Use OAuth2 authentication</li>
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
