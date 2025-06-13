
import { toast } from '@/hooks/use-toast';
import { DiagnosticOrchestrator } from './services/DiagnosticOrchestrator';
import { generateSetupInstructions } from './utils/setupInstructions';

interface DiagnosticConfig {
  wordpressUrl: string;
  username: string;
  password: string;
}

interface DiagnosticResult {
  overallSuccess: boolean;
  issues: any[];
  recommendations: string[];
  testResults: any[];
  timestamp: number;
}

export class WordPressDiagnosticEngine {
  private orchestrator: DiagnosticOrchestrator;

  constructor() {
    this.orchestrator = new DiagnosticOrchestrator();
  }

  async runComprehensiveDiagnostic(config: DiagnosticConfig): Promise<DiagnosticResult> {
    return this.orchestrator.runComprehensiveDiagnostic(config);
  }

  generateSetupInstructions(): string {
    return generateSetupInstructions();
  }
}
