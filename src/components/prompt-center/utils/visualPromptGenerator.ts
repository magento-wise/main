
export const generateVisualPrompt = (user: any): string => {
  let prompt = `# DALL-E Banner Design Prompt for ${user.full_name || user.email}\n\n`;

  // Base banner prompt structure
  prompt += `Create a professional banner image specifically for articles written by this user. `;

  // Add company/brand context
  if (user.company) {
    prompt += `This is for ${user.company}. `;
  }

  // Add website context from analysis
  if (user.website_analysis_data) {
    const websiteData = user.website_analysis_data;
    
    if (websiteData.industry || websiteData.business_type) {
      prompt += `The business operates in the ${websiteData.industry || websiteData.business_type} industry. `;
    }

    if (websiteData.brand_colors && websiteData.brand_colors.length > 0) {
      prompt += `Use brand colors: ${websiteData.brand_colors.join(', ')}. `;
    }

    if (websiteData.visual_style) {
      prompt += `Visual style should be ${websiteData.visual_style}. `;
    }

    if (websiteData.tone) {
      prompt += `The brand tone is ${websiteData.tone}. `;
    }
  }

  // Add strategy settings context
  if (user.strategy_settings) {
    const strategy = user.strategy_settings;

    if (strategy.brand_voice) {
      prompt += `Brand voice is ${strategy.brand_voice}. `;
    }

    if (strategy.target_audience) {
      prompt += `Target audience: ${strategy.target_audience}. `;
    }

    if (strategy.content_themes && strategy.content_themes.length > 0) {
      prompt += `Main content themes include: ${strategy.content_themes.join(', ')}. `;
    }

    if (strategy.visual_preferences) {
      prompt += `Visual preferences: ${strategy.visual_preferences}. `;
    }
  }

  // Technical specifications
  prompt += `\n\n## Technical Requirements:\n`;
  prompt += `- Size: 1792x1024 pixels (horizontal banner format)\n`;
  prompt += `- Style: Professional and engaging\n`;
  prompt += `- Quality: High resolution\n`;
  prompt += `- Format: PNG\n`;
  prompt += `- No text overlays needed (text will be added separately)\n\n`;

  // Design guidelines
  prompt += `## Design Guidelines:\n`;
  prompt += `- Create a visually appealing banner that represents the brand\n`;
  prompt += `- Use appropriate colors that match the brand identity\n`;
  prompt += `- Include relevant visual elements that relate to the industry/business\n`;
  prompt += `- Ensure the design is clean and professional\n`;
  prompt += `- Make it suitable for article headers and social media sharing\n`;
  prompt += `- Focus on visual impact and brand recognition\n\n`;

  // Article-specific adaptations
  prompt += `## Article-Specific Adaptations:\n`;
  prompt += `When generating banners for specific articles, adapt this base prompt by:\n`;
  prompt += `1. Adding the article title context\n`;
  prompt += `2. Including relevant imagery related to the article topic\n`;
  prompt += `3. Adjusting colors/mood to match the article's subject matter\n`;
  prompt += `4. Ensuring the visual style remains consistent with the brand\n\n`;

  // Example usage
  prompt += `## Example Usage:\n`;
  prompt += `"Create a professional banner image for an article titled '[ARTICLE_TITLE]' `;
  if (user.company) {
    prompt += `by ${user.company} `;
  }
  if (user.website_analysis_data?.industry) {
    prompt += `in the ${user.website_analysis_data.industry} industry. `;
  }
  prompt += `[Add article-specific context here]. Use the brand guidelines above and ensure the design is engaging and professional."\n\n`;

  // Additional notes
  prompt += `## Notes:\n`;
  prompt += `- This prompt should be customized for each specific article\n`;
  prompt += `- Brand consistency is key across all generated banners\n`;
  prompt += `- Consider the article's mood and topic when generating\n`;
  prompt += `- Always maintain professional quality and visual appeal\n`;

  return prompt;
};
