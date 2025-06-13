
import React, { useState } from 'react';
import { DiagnosticTabs } from './components/DiagnosticTabs';
import { useDiagnosticEngine } from './hooks/useDiagnosticEngine';

interface EnhancedWordPressDiagnosticsProps {
  wordpressUrl: string;
  username: string;
  password: string;
  onTestComplete?: (success: boolean, details?: any) => void;
}

export const EnhancedWordPressDiagnostics: React.FC<EnhancedWordPressDiagnosticsProps> = ({
  wordpressUrl,
  username,
  password,
  onTestComplete
}) => {
  const [activeTab, setActiveTab] = useState('validator');
  const { 
    fullDiagnosticRunning, 
    diagnosticResults, 
    runFullDiagnostic, 
    generateSetupInstructions 
  } = useDiagnosticEngine();

  const handleRunFullDiagnostic = () => {
    runFullDiagnostic(wordpressUrl, username, password, onTestComplete);
  };

  const handleValidationComplete = (results: any[]) => {
    const success = results.some(r => r.success && r.method.includes('Authentication'));
    onTestComplete?.(success, results);
  };

  return (
    <div className="space-y-4">
      <DiagnosticTabs
        activeTab={activeTab}
        onTabChange={setActiveTab}
        wordpressUrl={wordpressUrl}
        username={username}
        password={password}
        diagnosticResults={diagnosticResults}
        fullDiagnosticRunning={fullDiagnosticRunning}
        onValidationComplete={handleValidationComplete}
        onRunFullDiagnostic={handleRunFullDiagnostic}
        onGenerateSetupInstructions={generateSetupInstructions}
      />
    </div>
  );
};
