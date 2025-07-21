import { supabase } from '@/integrations/supabase/client';

export interface GenerateImageParams {
  prompt: string;
  model?: 'gpt-image-1' | 'dall-e-3' | 'dall-e-2';
  size?: '1024x1024' | '1792x1024' | '1024x1792' | '256x256' | '512x512';
  quality?: 'standard' | 'hd';
}

export interface GenerateImageResponse {
  imageUrl: string;
  prompt: string;
  filename: string;
  message: string;
}

export class ImageGenerationService {
  /**
   * Generates an image using OpenAI and stores it permanently in Supabase storage
   * @param params Image generation parameters
   * @returns Promise with permanent image URL
   */
  static async generatePermanentImage(params: GenerateImageParams): Promise<GenerateImageResponse> {
    const { data, error } = await supabase.functions.invoke('generate-permanent-image', {
      body: params
    });

    if (error) {
      throw new Error(`Image generation failed: ${error.message}`);
    }

    if (!data?.imageUrl) {
      throw new Error('No image URL returned from generation service');
    }

    return data;
  }

  /**
   * Helper method for quick image generation with default settings
   * @param prompt The text prompt for image generation
   * @returns Promise with permanent image URL
   */
  static async generateQuickImage(prompt: string): Promise<string> {
    const result = await this.generatePermanentImage({
      prompt,
      model: 'gpt-image-1',
      size: '1024x1024',
      quality: 'hd'
    });
    
    return result.imageUrl;
  }
}

// Export convenience function for backward compatibility
export const generatePermanentImage = ImageGenerationService.generatePermanentImage;
export const generateQuickImage = ImageGenerationService.generateQuickImage;