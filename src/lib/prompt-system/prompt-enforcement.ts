/**
 * Enforces the use of hierarchical prompts and blocks hardcoded prompts
 */

export const HARDCODED_PATTERNS = [
  /Generate a comprehensive.*article/i,
  /Create a detailed.*professional article/i,
  /Please create.*SEO-optimized/i,
  /Write an article.*based on/i,
  /TITLE:.*EXCERPT:.*CONTENT:/i,
  /Make the content valuable.*engaging/i
];

export const REQUIRED_MARKERS = [
  'HIERARCHICAL_PROMPT_SYSTEM',
  'USER_STRATEGY_APPLIED',
  'QUALITY_SCORE'
];

export function detectHardcodedPrompt(prompt: string) {
  const matches = HARDCODED_PATTERNS.filter(pattern => pattern.test(prompt));
  return {
    isHardcoded: matches.length > 0,
    detectedPatterns: matches.map(p => p.toString()),
    confidence: matches.length * 25 > 100 ? 100 : matches.length * 25
  };
}

export function validateHierarchicalPrompt(prompt: string) {
  const missing = REQUIRED_MARKERS.filter(m => !prompt.includes(m));
  if (missing.length > 0) {
    throw new Error(`🛑 Prompt is missing required enforcement markers: ${missing.join(', ')}`);
  }
}

export function addEnforcementMarkers(prompt: string, qualityScore: number) {
  return `${prompt}
<!-- HIERARCHICAL_PROMPT_SYSTEM: ENFORCED -->
<!-- USER_STRATEGY_APPLIED: TRUE -->
<!-- QUALITY_SCORE: ${qualityScore} -->
<!-- ENFORCED_AT: ${new Date().toISOString()} -->
<!-- ENFORCEMENT_VERSION: 1.0.0 -->`;
}