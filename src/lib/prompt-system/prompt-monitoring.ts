import { detectHardcodedPrompt } from './prompt-enforcement';

type Violation = {
  timestamp: string;
  location: string;
  prompt: string;
  confidence: number;
  patterns: string[];
};

const violations: Violation[] = [];

export function monitorPromptUsage(prompt: string, location: string): {
  isViolation: boolean;
  level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
} {
  const { isHardcoded, confidence, detectedPatterns } = detectHardcodedPrompt(prompt);
  if (!isHardcoded) return { isViolation: false, level: 'LOW' };

  const level = confidence >= 90 ? 'CRITICAL' : confidence >= 70 ? 'HIGH' : confidence >= 50 ? 'MEDIUM' : 'LOW';
  violations.push({
    timestamp: new Date().toISOString(),
    location,
    prompt: prompt.slice(0, 200),
    confidence,
    patterns: detectedPatterns
  });

  console.warn(`🚨 Prompt violation [${level}] at ${location}`, { confidence, detectedPatterns });
  return { isViolation: true, level };
}

export function getPromptMonitorDashboard() {
  const now = Date.now();
  const recent = violations.filter(v => new Date(v.timestamp).getTime() > now - 60 * 60 * 1000);
  const topLocations = Object.entries(
    violations.reduce((acc, v) => {
      acc[v.location] = (acc[v.location] || 0) + 1;
      return acc;
    }, {} as Record<string, number>)
  ).map(([location, count]) => ({ location, count }));

  return {
    totalViolations: violations.length,
    recentViolations: recent.length,
    topLocations: topLocations.sort((a, b) => b.count - a.count).slice(0, 5),
    averageConfidence:
      violations.length > 0 ? violations.reduce((sum, v) => sum + v.confidence, 0) / violations.length : 0,
    recentAlerts: violations.slice(-10)
  };
}