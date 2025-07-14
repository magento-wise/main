import { supabase } from "@/integrations/supabase/client";

export interface CorrectDALLERequest {
  model: "dall-e-2" | "dall-e-3";
  prompt: string;
  size: "1024x1024" | "1792x1024" | "1024x1792";
  quality?: "standard" | "hd";
  style?: "vivid" | "natural";
  n: 1;
}

export interface BannerGenerationResult {
  success: boolean;
  bannerUrl?: string;
  model?: string;
  size?: string;
  quality?: string;
  prompt?: string;
  generationTime?: string;
  error?: string;
}

export interface UserBannerSettings {
  id: string;
  user_id: string;
  customer_id: string;
  primary_brand_color?: string;
  secondary_brand_color?: string;
  design_style?: string;
  visual_mood?: string;
  business_industry?: string;
  image_quality_level: 'basic' | 'standard' | 'moderate' | 'premium' | 'high';
  complexity_level: 'simple' | 'moderate' | 'complex';
}

export class CorrectedBannerGenerationService {
  
  // Map user quality preferences to correct API parameters
  private mapQualitySettings(userQuality: string): {
    model: "dall-e-2" | "dall-e-3";
    size: string;
    quality?: "standard" | "hd";
    style?: "vivid" | "natural";
  } {
    const qualityMappings = {
      'basic': {
        model: 'dall-e-2' as const,
        size: '1024x1024'
        // No quality parameter for DALL-E 2
      },
      'standard': {
        model: 'dall-e-2' as const,
        size: '1024x1024'
        // No quality parameter for DALL-E 2
      },
      'moderate': {
        model: 'dall-e-3' as const,
        size: '1792x1024',
        quality: 'standard' as const,
        style: 'natural' as const
      },
      'premium': {
        model: 'dall-e-3' as const,
        size: '1792x1024',
        quality: 'hd' as const,
        style: 'vivid' as const
      },
      'high': {
        model: 'dall-e-3' as const,
        size: '1792x1024',
        quality: 'hd' as const,
        style: 'vivid' as const
      }
    };

    return qualityMappings[userQuality] || qualityMappings['standard'];
  }

  // Build correct DALL-E prompt (max 4000 chars)
  private buildOptimizedPrompt(
    articleTitle: string, 
    bannerSettings: any
  ): string {
    let prompt = `Create a professional blog banner for: "${articleTitle}".`;
    
    // Add brand colors if available
    if (bannerSettings?.primary_brand_color) {
      prompt += ` Primary color: ${bannerSettings.primary_brand_color}.`;
    }
    
    if (bannerSettings?.secondary_brand_color) {
      prompt += ` Secondary color: ${bannerSettings.secondary_brand_color}.`;
    }
    
    // Add design style
    if (bannerSettings?.design_style) {
      prompt += ` Style: ${bannerSettings.design_style}.`;
    }
    
    // Add visual mood
    if (bannerSettings?.visual_mood) {
      prompt += ` Mood: ${bannerSettings.visual_mood}.`;
    }
    
    // Add industry context
    if (bannerSettings?.business_industry) {
      prompt += ` Industry: ${bannerSettings.business_industry}.`;
    }
    
    // Standard requirements
    prompt += ` High-quality, professional, horizontal banner. No text overlay. Clean, modern design.`;
    
    // Ensure prompt is under 4000 characters
    if (prompt.length > 4000) {
      prompt = prompt.substring(0, 3997) + '...';
    }
    
    return prompt;
  }

  // Generate banner with correct API parameters
  async generateBanner(
    articleId: string,
    userId: string,
    customerId: string,
    articleTitle: string,
    bannerSettings: any,
    openaiApiKey: string
  ): Promise<BannerGenerationResult> {
    const startTime = Date.now();
    
    try {
      console.log('🎨 Starting corrected banner generation...');
      
      // Get correct API parameters
      const qualityLevel = bannerSettings?.image_quality_level || 'standard';
      const apiParams = this.mapQualitySettings(qualityLevel);
      
      // Build optimized prompt
      const prompt = this.buildOptimizedPrompt(articleTitle, bannerSettings);
      
      // Construct correct API payload
      const requestPayload: CorrectDALLERequest = {
        model: apiParams.model,
        prompt,
        size: apiParams.size as any,
        n: 1
      };
      
      // Only add DALL-E 3 specific parameters
      if (apiParams.model === 'dall-e-3') {
        if (apiParams.quality) {
          requestPayload.quality = apiParams.quality;
        }
        if (apiParams.style) {
          requestPayload.style = apiParams.style;
        }
      }
      
      console.log('📋 Correct API payload:', JSON.stringify(requestPayload, null, 2));
      
      // Call OpenAI API with correct parameters
      const response = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${openaiApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestPayload)
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`OpenAI API Error: ${JSON.stringify(errorData)}`);
      }
      
      const result = await response.json();
      const bannerUrl = result.data[0].url;
      const generationTime = Date.now() - startTime;
      
      // Store banner record with correct tracking data
      await supabase
        .from('article_banners')
        .insert({
          article_id: articleId,
          user_id: userId,
          customer_id: customerId,
          banner_url: bannerUrl,
          banner_prompt: prompt,
          generation_status: 'completed',
          generation_started_at: new Date(startTime).toISOString(),
          generation_completed_at: new Date().toISOString(),
          dalle_model_used: apiParams.model,
          actual_image_size: apiParams.size,
          generation_duration_ms: generationTime,
          ai_service_used: 'openai-dalle',
          banner_width: apiParams.size === '1024x1024' ? 1024 : 1792,
          banner_height: apiParams.size === '1024x1792' ? 1792 : 1024,
          file_format: 'png'
        });
      
      console.log('✅ Banner generated successfully');
      
      return {
        success: true,
        bannerUrl,
        model: apiParams.model,
        size: apiParams.size,
        quality: apiParams.quality || 'default',
        prompt,
        generationTime: new Date().toISOString()
      };
      
    } catch (error) {
      console.error('❌ Banner generation failed:', error);
      
      // Store failed banner record
      await supabase
        .from('article_banners')
        .insert({
          article_id: articleId,
          user_id: userId,
          customer_id: customerId,
          generation_status: 'failed',
          error_message: error.message,
          generation_started_at: new Date(startTime).toISOString(),
          generation_completed_at: new Date().toISOString(),
          generation_duration_ms: Date.now() - startTime,
          ai_service_used: 'openai-dalle'
        });
      
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Validate API parameters before making request
  static validateDALLERequest(request: CorrectDALLERequest): boolean {
    const validModels = ['dall-e-2', 'dall-e-3'];
    const validSizes = ['1024x1024', '1792x1024', '1024x1792'];
    const validQualities = ['standard', 'hd'];
    const validStyles = ['vivid', 'natural'];

    if (!validModels.includes(request.model)) return false;
    if (!validSizes.includes(request.size)) return false;
    if (request.quality && !validQualities.includes(request.quality)) return false;
    if (request.style && !validStyles.includes(request.style)) return false;
    if (request.prompt.length > 4000) return false;
    if (request.n !== 1) return false;

    // DALL-E 2 doesn't support quality or style parameters
    if (request.model === 'dall-e-2' && (request.quality || request.style)) return false;
    
    return true;
  }
}