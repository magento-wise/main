
interface BrandSettings {
  primaryColor: string;
  secondaryColor: string;
  accentColor?: string;
  style: 'modern' | 'professional' | 'minimal' | 'creative' | 'tech' | 'corporate';
  industry: string;
  mood: 'energetic' | 'calm' | 'sophisticated' | 'playful' | 'authoritative';
  visualElements: string[];
  brandPersonality: string[];
}

interface ArticleData {
  title: string;
  category: string;
  content: string;
  topic?: string;
}

interface DALLEBrandExtension {
  imageStyle: 'abstract' | 'geometric' | 'organic' | 'tech' | 'artistic';
  colorIntensity: 'subtle' | 'moderate' | 'vibrant';
  complexityLevel: 'simple' | 'moderate' | 'complex';
  preferredElements: string[];
  avoidElements: string[];
  inspirationKeywords: string[];
}

const categoryThemes = {
  'marketing': 'growth arrows, network connections, digital marketing elements',
  'technology': 'circuit patterns, data visualization, futuristic tech elements',
  'business': 'corporate geometry, success symbols, professional patterns',
  'ai': 'neural networks, data flows, algorithmic patterns',
  'finance': 'upward trends, stability symbols, analytical elements',
  'education': 'knowledge symbols, learning pathways, enlightenment themes',
  'healthcare': 'wellness patterns, care symbols, medical abstractions',
  'default': 'modern geometric patterns, professional design elements'
};

const styleTranslations = {
  modern: "clean lines, contemporary design, minimalist elements, sleek gradients",
  professional: "corporate aesthetic, polished finish, structured composition, business-grade quality",
  minimal: "simple shapes, negative space, monochromatic focus, essential elements only",
  creative: "artistic flair, dynamic composition, innovative patterns, expressive design",
  tech: "digital aesthetic, high-tech elements, futuristic design, technological patterns",
  corporate: "formal design, institutional quality, executive aesthetic, authoritative presence"
};

export class DALLEBannerService {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async generateBanner(
    articleData: ArticleData,
    brandSettings: BrandSettings,
    dalleExtension?: DALLEBrandExtension
  ): Promise<string> {
    const prompt = this.buildPrompt(articleData, brandSettings, dalleExtension);
    
    try {
      const response = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: "dall-e-3",
          prompt: prompt,
          size: "1536x1024",
          quality: "hd",
          style: this.getDALLEStyle(brandSettings),
          n: 1,
        }),
      });

      if (!response.ok) {
        throw new Error(`DALL-E API error: ${response.statusText}`);
      }

      const data = await response.json();
      return data.data[0].url;
    } catch (error: any) {
      console.error('DALL-E Banner Generation Error:', error);
      throw new Error(`Banner generation failed: ${error.message}`);
    }
  }

  private buildPrompt(
    article: ArticleData,
    brand: BrandSettings,
    extension?: DALLEBrandExtension
  ): string {
    const theme = categoryThemes[article.category as keyof typeof categoryThemes] || categoryThemes.default;
    const styleDesc = styleTranslations[brand.style];
    const complexity = extension?.complexityLevel || 'moderate';
    const colorIntensity = extension?.colorIntensity || 'moderate';

    let prompt = `
Create a professional featured image for ${article.category || 'business'} content about "${article.title}".

Visual Style: ${styleDesc}
Color Palette: Primary ${brand.primaryColor}, Secondary ${brand.secondaryColor}
${brand.accentColor ? `Accent ${brand.accentColor}` : ''}
Mood: ${brand.mood} and ${brand.industry}-focused
Visual Elements: ${brand.visualElements?.join(', ') || 'modern elements'} with ${theme}
Complexity: ${complexity} level of detail
Color Intensity: ${colorIntensity} color saturation

Requirements:
- Abstract conceptual design
- NO TEXT, letters, numbers, or typography anywhere
- NO people, faces, hands, or characters
- NO logos or brand symbols
- High contrast professional quality
- ${brand.mood} emotional tone
- ${brand.industry} industry relevance
- Modern digital aesthetic
- Clean composition suitable for blog featured image

Focus on: ${theme}
Art style: High-quality digital art, professional design, ${extension?.imageStyle || 'abstract'} aesthetic
    `.trim();

    if (extension?.inspirationKeywords?.length) {
      prompt += `\nInspiration keywords: ${extension.inspirationKeywords.join(', ')}`;
    }

    if (extension?.avoidElements?.length) {
      prompt += `\nAvoid: ${extension.avoidElements.join(', ')}`;
    }

    return prompt;
  }

  private getDALLEStyle(brand: BrandSettings): "vivid" | "natural" {
    const energeticMoods = ['energetic', 'playful'];
    const energeticPersonalities = ['dynamic', 'innovative'];
    
    const isEnergetic = energeticMoods.includes(brand.mood) || 
                      brand.brandPersonality?.some(p => energeticPersonalities.includes(p));
    
    return isEnergetic ? 'vivid' : 'natural';
  }
}

export enum BannerGenerationError {
  DALLE_API_ERROR = "DALL-E API unavailable",
  CONTENT_POLICY_VIOLATION = "Content violates DALL-E policies",
  QUOTA_EXCEEDED = "Monthly DALL-E quota exceeded",
  PROCESSING_FAILED = "Image processing failed",
  UPLOAD_FAILED = "Banner upload failed"
}

export const bannerStates = {
  queued: "Banner generation queued",
  generating: "Creating custom featured image...",
  processing: "Processing and optimizing image...",
  complete: "Featured image ready",
  error: "Banner generation failed - using fallback"
};
