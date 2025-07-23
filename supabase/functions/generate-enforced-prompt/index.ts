import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.9';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Hardcoded patterns for detection
const HARDCODED_PATTERNS = [
  /Generate a comprehensive.*article/i,
  /Create a detailed.*professional article/i,
  /Please create.*SEO-optimized/i,
  /Write an article.*based on/i,
  /TITLE:.*EXCERPT:.*CONTENT:/i,
  /Make the content valuable.*engaging/i
];

const REQUIRED_MARKERS = [
  'HIERARCHICAL_PROMPT_SYSTEM',
  'USER_STRATEGY_APPLIED',
  'QUALITY_SCORE'
];

function detectHardcodedPrompt(prompt: string) {
  const matches = HARDCODED_PATTERNS.filter(pattern => pattern.test(prompt));
  return {
    isHardcoded: matches.length > 0,
    detectedPatterns: matches.map(p => p.toString()),
    confidence: matches.length * 25 > 100 ? 100 : matches.length * 25
  };
}

function validateHierarchicalPrompt(prompt: string) {
  const missing = REQUIRED_MARKERS.filter(m => !prompt.includes(m));
  if (missing.length > 0) {
    throw new Error(`🛑 Prompt is missing required enforcement markers: ${missing.join(', ')}`);
  }
}

function addEnforcementMarkers(prompt: string, qualityScore: number) {
  return `${prompt}
<!-- HIERARCHICAL_PROMPT_SYSTEM: ENFORCED -->
<!-- USER_STRATEGY_APPLIED: TRUE -->
<!-- QUALITY_SCORE: ${qualityScore} -->
<!-- ENFORCED_AT: ${new Date().toISOString()} -->
<!-- ENFORCEMENT_VERSION: 1.0.0 -->`;
}

function calculatePromptQuality(prompt: string, userSettings: any): number {
  let score = 50; // Base score
  
  // Check for strategy completeness
  if (userSettings?.contentGoal) score += 10;
  if (userSettings?.communicationStyle) score += 10;
  if (userSettings?.audienceProfile) score += 10;
  if (userSettings?.customInstructions) score += 10;
  
  // Check prompt length and structure
  if (prompt.length > 500) score += 5;
  if (prompt.length > 1000) score += 5;
  
  // Penalize for hardcoded patterns
  const { confidence } = detectHardcodedPrompt(prompt);
  score -= (confidence / 4); // Reduce score based on hardcoded confidence
  
  return Math.max(0, Math.min(100, score));
}

function buildPromptFromUserSettings(userSettings: any): string {
  const sections = [];
  
  // System role
  sections.push("You are an expert content writer specializing in creating high-quality, engaging articles.");
  
  // Content goal specific instructions
  if (userSettings?.contentGoal) {
    switch (userSettings.contentGoal) {
      case 'brandBuilding':
        sections.push("Focus on building brand authority and establishing thought leadership.");
        break;
      case 'leadGeneration':
        sections.push("Include compelling calls-to-action and lead magnets.");
        break;
      case 'seoFocus':
        sections.push("Optimize for search engines with strategic keyword placement and structure.");
        break;
      case 'communityBuilding':
        sections.push("Encourage engagement and community interaction.");
        break;
      case 'education':
        sections.push("Provide comprehensive educational value and actionable insights.");
        break;
    }
  }
  
  // Communication style
  if (userSettings?.communicationStyle) {
    sections.push(`Adopt a ${userSettings.communicationStyle} tone throughout the content.`);
  }
  
  // Content depth and length
  if (userSettings?.contentDepth) {
    const depthInstructions = {
      'overview': 'Provide a high-level overview with key points.',
      'stepByStep': 'Break down information into clear, actionable steps.',
      'deepAnalysis': 'Provide in-depth analysis with detailed explanations.',
      'comprehensive': 'Create comprehensive coverage of the topic with multiple perspectives.'
    };
    sections.push(depthInstructions[userSettings.contentDepth] || '');
  }
  
  // Audience profile adjustments
  if (userSettings?.audienceProfile) {
    const profile = userSettings.audienceProfile;
    if (profile.professionalLevel) {
      sections.push(`Tailor content for ${profile.professionalLevel} level professionals.`);
    }
    if (profile.techSavviness) {
      sections.push(`Adjust technical complexity for ${profile.techSavviness} audience.`);
    }
  }
  
  // Custom instructions
  if (userSettings?.customInstructions) {
    sections.push(`Additional requirements: ${userSettings.customInstructions}`);
  }
  
  // SEO requirements
  if (userSettings?.includeMetrics !== false) {
    sections.push("Include relevant metrics and data points to support claims.");
  }
  
  // Minimum word count
  if (userSettings?.minimumWordCount) {
    sections.push(`Ensure the article contains at least ${userSettings.minimumWordCount} words.`);
  }
  
  return sections.filter(Boolean).join('\n\n');
}

serve(async (req) => {
  console.log('🚀 Generate enforced prompt function called');
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { 
      userSettings, 
      enforceHierarchical = true, 
      blockHardcoded = true,
      transcript = '',
      location = 'unknown'
    } = await req.json();

    console.log('📥 Request data received:', { 
      hasUserSettings: !!userSettings, 
      enforceHierarchical, 
      blockHardcoded,
      transcriptLength: transcript.length,
      location
    });

    // Build base prompt from user settings
    const basePrompt = buildPromptFromUserSettings(userSettings);
    console.log('📝 Base prompt built, length:', basePrompt.length);

    // Check for hardcoded patterns
    const { isHardcoded, confidence, detectedPatterns } = detectHardcodedPrompt(basePrompt);
    console.log('🔍 Hardcoded detection result:', { isHardcoded, confidence, detectedPatterns });

    // Block hardcoded prompts if enabled
    if (blockHardcoded && isHardcoded) {
      console.warn('🚫 Hardcoded prompt blocked:', { confidence, detectedPatterns, location });
      return new Response(
        JSON.stringify({ 
          error: 'Hardcoded prompt detected and blocked',
          confidence,
          detectedPatterns,
          location
        }), 
        { 
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Add transcript if provided
    let enhancedPrompt = basePrompt;
    if (transcript) {
      enhancedPrompt += `\n\nSource Content:\n${transcript}`;
    }

    // Calculate quality score
    const qualityScore = calculatePromptQuality(enhancedPrompt, userSettings);
    console.log('📊 Quality score calculated:', qualityScore);

    // Add enforcement markers if enabled
    const finalPrompt = enforceHierarchical 
      ? addEnforcementMarkers(enhancedPrompt, qualityScore)
      : enhancedPrompt;

    // Validate hierarchical prompt if enforcement is enabled
    if (enforceHierarchical) {
      try {
        validateHierarchicalPrompt(finalPrompt);
        console.log('✅ Hierarchical prompt validation passed');
      } catch (error) {
        console.error('❌ Hierarchical prompt validation failed:', error.message);
        return new Response(
          JSON.stringify({ 
            error: 'Hierarchical prompt validation failed',
            details: error.message
          }), 
          { 
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }
    }

    console.log('✅ Prompt generation completed successfully');

    return new Response(
      JSON.stringify({ 
        prompt: finalPrompt, 
        isEnforced: enforceHierarchical,
        qualityScore,
        hardcodedDetection: {
          isHardcoded,
          confidence,
          detectedPatterns
        },
        metadata: {
          promptLength: finalPrompt.length,
          generatedAt: new Date().toISOString(),
          location,
          enforcementVersion: '1.0.0'
        }
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('💥 Error in generate-enforced-prompt function:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        message: error.message 
      }), 
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});