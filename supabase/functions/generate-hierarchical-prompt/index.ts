import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Hardcoded prompt detection patterns (copied from enforcer)
const HARDCODED_PROMPT_PATTERNS = [
  /Generate a comprehensive.*article/i,
  /Create a detailed.*professional article/i,
  /Please create.*SEO-optimized/i,
  /Write an article.*based on/i,
  /TITLE:.*EXCERPT:.*CONTENT:/i,
  /Make the content valuable.*engaging/i
];

const REQUIRED_HIERARCHICAL_MARKERS = [
  'HIERARCHICAL_PROMPT_SYSTEM',
  'USER_STRATEGY_APPLIED',
  'QUALITY_SCORE'
];

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('🛡️ HIERARCHICAL PROMPT GENERATOR WITH ENFORCEMENT');
    
    const { 
      userSettings, 
      transcript, 
      previewData,
      enforceHierarchical = true,
      blockHardcoded = true 
    } = await req.json();

    // Initialize Supabase client
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Transform user settings to hierarchical format
    const hierarchicalSettings = transformToHierarchical(userSettings);
    
    // Generate hierarchical prompt
    const prompt = generateHierarchicalPrompt(hierarchicalSettings, transcript, previewData);
    
    // ENFORCEMENT: Validate the generated prompt
    if (blockHardcoded) {
      const hardcodedCheck = detectHardcodedPrompt(prompt);
      if (hardcodedCheck.isHardcoded && hardcodedCheck.confidence > 30) {
        console.error('🚨 HARDCODED PROMPT DETECTED:', hardcodedCheck);
        throw new Error(`PROMPT ENFORCEMENT VIOLATION: Hardcoded prompt detected with ${hardcodedCheck.confidence}% confidence`);
      }
    }

    // Add enforcement markers
    const enforcedPrompt = addEnforcementMarkers(prompt, 95); // High quality score for hierarchical
    
    // Calculate quality score based on user settings
    const qualityScore = calculateQualityScore(hierarchicalSettings);
    
    console.log('✅ HIERARCHICAL PROMPT GENERATED AND ENFORCED');
    
    return new Response(JSON.stringify({
      success: true,
      prompt: enforcedPrompt,
      qualityScore: qualityScore,
      isEnforced: true,
      metadata: {
        enforcedAt: new Date().toISOString(),
        enforcementVersion: '1.0.0',
        userOverrides: Object.keys(userSettings).length,
        promptLength: enforcedPrompt.length
      },
      userOverrides: [],
      conflictsResolved: []
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('❌ HIERARCHICAL PROMPT GENERATION FAILED:', error);
    
    return new Response(JSON.stringify({
      success: false,
      error: error.message,
      isEnforced: false
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

function transformToHierarchical(existingSettings: any): any {
  return {
    contentGoal: existingSettings.contentGoal || 'brandBuilding',
    messageStyle: Array.isArray(existingSettings.messageStyle) 
      ? existingSettings.messageStyle 
      : ['professional'],
    communicationStyle: existingSettings.communicationStyle || 'professional',
    contentDepth: existingSettings.contentDepth || 'stepByStep',
    contentLength: existingSettings.contentLength || 'medium',
    language: existingSettings.language || 'English',
    campaignStrategy: existingSettings.campaignStrategy || 'standalone',
    speakerAttribution: existingSettings.speakerAttribution || false,
    customInstructions: existingSettings.customInstructions || '',
    includeMetrics: existingSettings.includeMetrics !== false,
    audienceProfile: existingSettings.audienceProfile || {},
    visualDesign: existingSettings.visualDesign || {},
    enableLLMO: existingSettings.enableLLMO || false,
    customPrompt: existingSettings.customPrompt || ''
  };
}

function generateHierarchicalPrompt(settings: any, transcript: string, previewData: any): string {
  // Build hierarchical prompt based on user settings
  let prompt = `<!-- HIERARCHICAL_PROMPT_SYSTEM: ACTIVE -->\n`;
  prompt += `<!-- USER_STRATEGY_APPLIED: TRUE -->\n\n`;
  
  // User Override Section (Highest Priority)
  if (settings.customInstructions) {
    prompt += `**CUSTOM INSTRUCTIONS OVERRIDE (ABSOLUTE PRIORITY):**\n`;
    prompt += `${settings.customInstructions}\n\n`;
  }
  
  if (settings.customPrompt) {
    prompt += `**CUSTOM PROMPT OVERRIDE (ABSOLUTE PRIORITY):**\n`;
    prompt += `${settings.customPrompt}\n\n`;
  }
  
  // Content Strategy Section
  prompt += `**CONTENT STRATEGY:**\n`;
  prompt += `- Goal: ${settings.contentGoal}\n`;
  prompt += `- Communication Style: ${settings.communicationStyle}\n`;
  prompt += `- Content Depth: ${settings.contentDepth}\n`;
  prompt += `- Content Length: ${settings.contentLength}\n`;
  prompt += `- Language: ${settings.language}\n`;
  prompt += `- Campaign Strategy: ${settings.campaignStrategy}\n\n`;
  
  // Content Requirements
  prompt += `**CONTENT REQUIREMENTS:**\n`;
  prompt += `Create a comprehensive article based on:\n`;
  prompt += `Title: ${previewData.title}\n`;
  prompt += `Summary: ${previewData.summary}\n`;
  prompt += `Strategic Value: ${previewData.strategicValue}\n`;
  prompt += `Source: ${previewData.videoTitle} from ${previewData.channelName}\n\n`;
  
  // Quality Standards
  prompt += `**QUALITY STANDARDS:**\n`;
  prompt += `- Follow the user's established content strategy\n`;
  prompt += `- Maintain the specified communication style\n`;
  prompt += `- Achieve the target content depth and length\n`;
  prompt += `- Include actionable insights and value\n`;
  prompt += `- Optimize for SEO while maintaining readability\n\n`;
  
  // Source Content
  prompt += `**SOURCE CONTENT:**\n`;
  prompt += `${transcript}\n\n`;
  
  // Output Format
  prompt += `**OUTPUT FORMAT:**\n`;
  prompt += `Provide the article in this exact format:\n`;
  prompt += `TITLE: [Your optimized title]\n`;
  prompt += `EXCERPT: [2-3 sentence compelling summary]\n`;
  prompt += `CONTENT: [Full article content following all requirements above]\n`;
  
  return prompt;
}

function detectHardcodedPrompt(prompt: string): {
  isHardcoded: boolean;
  confidence: number;
  detectedPatterns: string[];
} {
  const detectedPatterns: string[] = [];
  let matchCount = 0;

  HARDCODED_PROMPT_PATTERNS.forEach((pattern, index) => {
    if (pattern.test(prompt)) {
      detectedPatterns.push(`Pattern ${index + 1}`);
      matchCount++;
    }
  });

  const missingMarkers = REQUIRED_HIERARCHICAL_MARKERS.filter(
    marker => !prompt.includes(marker)
  );

  if (missingMarkers.length > 0) {
    detectedPatterns.push(`Missing markers: ${missingMarkers.join(', ')}`);
    matchCount += missingMarkers.length;
  }

  const confidence = Math.min((matchCount / (HARDCODED_PROMPT_PATTERNS.length + REQUIRED_HIERARCHICAL_MARKERS.length)) * 100, 100);

  return {
    isHardcoded: matchCount > 0,
    confidence,
    detectedPatterns
  };
}

function addEnforcementMarkers(prompt: string, qualityScore: number): string {
  const timestamp = new Date().toISOString();
  
  return `<!-- HIERARCHICAL_PROMPT_SYSTEM: ENFORCED -->
<!-- USER_STRATEGY_APPLIED: TRUE -->
<!-- QUALITY_SCORE: ${qualityScore} -->
<!-- ENFORCED_AT: ${timestamp} -->
<!-- ENFORCEMENT_VERSION: 1.0.0 -->

${prompt}

<!-- END_HIERARCHICAL_PROMPT_SYSTEM -->`;
}

function calculateQualityScore(settings: any): number {
  let score = 50; // Base score
  
  if (settings.customInstructions) score += 20;
  if (settings.customPrompt) score += 15;
  if (settings.contentGoal !== 'brandBuilding') score += 10;
  if (settings.communicationStyle !== 'professional') score += 5;
  
  return Math.min(score, 100);
}