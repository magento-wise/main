
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, XCircle, AlertTriangle, Loader2, Wrench } from 'lucide-react';

interface DiagnosticTabProps {
  diagnosticResults: any;
  fullDiagnosticRunning: boolean;
  onRunFullDiagnostic: () => void;
}

export const DiagnosticTab: React.FC<DiagnosticTabProps> = ({
  diagnosticResults,
  fullDiagnosticRunning,
  onRunFullDiagnostic
}) => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <span>Comprehensive Diagnostic</span>
          <Button
            onClick={onRunFullDiagnostic}
            disabled={fullDiagnosticRunning}
            variant="outline"
            size="sm"
            className="border-purple-500/20 text-purple-400 hover:bg-purple-500/10"
          >
            {fullDiagnosticRunning ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Running...
              </>
            ) : (
              <>
                <Wrench className="w-4 h-4 mr-2" />
                Run Full Diagnostic
              </>
            )}
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {diagnosticResults ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
              <span className="text-white font-medium">Overall Status</span>
              <Badge className={diagnosticResults.overallSuccess ? 
                'bg-green-500/20 text-green-400 border-green-500/20' : 
                'bg-red-500/20 text-red-400 border-red-500/20'
              }>
                {diagnosticResults.overallSuccess ? (
                  <>
                    <CheckCircle className="w-4 h-4 mr-1" />
                    All Systems Operational
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 mr-1" />
                    Issues Detected
                  </>
                )}
              </Badge>
            </div>

            {diagnosticResults.issues && diagnosticResults.issues.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-white font-medium">Issues Found:</h4>
                {diagnosticResults.issues.map((issue: any, index: number) => (
                  <Alert key={index} className="bg-red-500/10 border-red-500/20">
                    <AlertTriangle className="h-4 w-4 text-red-400" />
                    <AlertDescription className="text-red-300">
                      <div className="font-semibold">{issue.type}</div>
                      <div className="text-sm mt-1">{issue.description}</div>
                      {issue.solution && (
                        <div className="text-sm mt-2 text-red-200">
                          <strong>Solution:</strong> {issue.solution}
                        </div>
                      )}
                    </AlertDescription>
                  </Alert>
                ))}
              </div>
            )}

            {diagnosticResults.recommendations && diagnosticResults.recommendations.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-white font-medium">Recommendations:</h4>
                {diagnosticResults.recommendations.map((rec: string, index: number) => (
                  <Alert key={index} className="bg-blue-500/10 border-blue-500/20">
                    <AlertDescription className="text-blue-300 text-sm">
                      {rec}
                    </AlertDescription>
                  </Alert>
                ))}
              </div>
            )}
          </div>
        ) : (
          <Alert className="bg-blue-500/10 border-blue-500/20">
            <AlertTriangle className="h-4 w-4 text-blue-400" />
            <AlertDescription className="text-blue-300">
              Click "Run Full Diagnostic" to perform a comprehensive analysis of your WordPress connection.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
};
