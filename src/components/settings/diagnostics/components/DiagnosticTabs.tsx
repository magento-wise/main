
import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TestTube, Wrench, FileText } from 'lucide-react';
import { ValidatorTab } from '../tabs/ValidatorTab';
import { DiagnosticTab } from '../tabs/DiagnosticTab';
import { InstructionsTab } from '../tabs/InstructionsTab';

interface DiagnosticTabsProps {
  activeTab: string;
  onTabChange: (value: string) => void;
  wordpressUrl: string;
  username: string;
  password: string;
  diagnosticResults: any;
  fullDiagnosticRunning: boolean;
  onValidationComplete?: (results: any[]) => void;
  onRunFullDiagnostic: () => void;
  onGenerateSetupInstructions: () => void;
}

export const DiagnosticTabs: React.FC<DiagnosticTabsProps> = ({
  activeTab,
  onTabChange,
  wordpressUrl,
  username,
  password,
  diagnosticResults,
  fullDiagnosticRunning,
  onValidationComplete,
  onRunFullDiagnostic,
  onGenerateSetupInstructions
}) => {
  return (
    <Tabs value={activeTab} onValueChange={onTabChange} className="w-full">
      <TabsList className="grid w-full grid-cols-3 bg-white/5">
        <TabsTrigger value="validator" className="text-white data-[state=active]:bg-blue-500/20">
          <TestTube className="w-4 h-4 mr-2" />
          Quick Validator
        </TabsTrigger>
        <TabsTrigger value="diagnostic" className="text-white data-[state=active]:bg-blue-500/20">
          <Wrench className="w-4 h-4 mr-2" />
          Full Diagnostic
        </TabsTrigger>
        <TabsTrigger value="instructions" className="text-white data-[state=active]:bg-blue-500/20">
          <FileText className="w-4 h-4 mr-2" />
          Setup Guide
        </TabsTrigger>
      </TabsList>

      <TabsContent value="validator" className="space-y-4">
        <ValidatorTab
          wordpressUrl={wordpressUrl}
          username={username}
          password={password}
          onValidationComplete={onValidationComplete}
        />
      </TabsContent>

      <TabsContent value="diagnostic" className="space-y-4">
        <DiagnosticTab
          diagnosticResults={diagnosticResults}
          fullDiagnosticRunning={fullDiagnosticRunning}
          onRunFullDiagnostic={onRunFullDiagnostic}
        />
      </TabsContent>

      <TabsContent value="instructions" className="space-y-4">
        <InstructionsTab
          onGenerateSetupInstructions={onGenerateSetupInstructions}
        />
      </TabsContent>
    </Tabs>
  );
};
