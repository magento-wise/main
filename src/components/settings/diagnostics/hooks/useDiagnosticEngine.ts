
import { useState } from 'react';
import { WordPressDiagnosticEngine } from '../WordPressDiagnosticEngine';
import { toast } from '@/hooks/use-toast';

export const useDiagnosticEngine = () => {
  const [diagnosticEngine] = useState(() => new WordPressDiagnosticEngine());
  const [fullDiagnosticRunning, setFullDiagnosticRunning] = useState(false);
  const [diagnosticResults, setDiagnosticResults] = useState<any>(null);

  const runFullDiagnostic = async (
    wordpressUrl: string,
    username: string,
    password: string,
    onTestComplete?: (success: boolean, details?: any) => void
  ) => {
    if (!wordpressUrl || !username || !password) {
      toast({
        title: "Missing Information",
        description: "Please fill in all WordPress connection details first.",
        variant: "destructive"
      });
      return;
    }

    setFullDiagnosticRunning(true);
    
    try {
      const results = await diagnosticEngine.runComprehensiveDiagnostic({
        wordpressUrl,
        username,
        password
      });
      
      setDiagnosticResults(results);
      onTestComplete?.(results.overallSuccess, results);
      
      if (results.overallSuccess) {
        toast({
          title: "Diagnostic Complete",
          description: "WordPress connection is working properly!",
        });
      } else {
        toast({
          title: "Issues Detected",
          description: `Found ${results.issues.length} issue(s) that need attention.`,
          variant: "destructive"
        });
      }
      
    } catch (error) {
      console.error('Full diagnostic failed:', error);
      toast({
        title: "Diagnostic Failed",
        description: "An error occurred while running diagnostics.",
        variant: "destructive"
      });
    } finally {
      setFullDiagnosticRunning(false);
    }
  };

  const generateSetupInstructions = () => {
    const instructions = diagnosticEngine.generateSetupInstructions();
    
    // Create a downloadable text file with instructions
    const blob = new Blob([instructions], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wordpress-setup-instructions.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast({
      title: "Instructions Downloaded",
      description: "WordPress setup instructions have been saved to your downloads.",
    });
  };

  return {
    fullDiagnosticRunning,
    diagnosticResults,
    runFullDiagnostic,
    generateSetupInstructions
  };
};
