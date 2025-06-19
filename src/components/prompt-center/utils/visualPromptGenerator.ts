
export const generateVisualPrompt = (user: any): string => {
  let prompt = `# Model-E Banner Design Prompts for ${user.full_name || user.email}\n\n`;

  // Base banner prompt structure for articles
  prompt += `## Article-Specific Banner Generation\n\n`;
  prompt += `For each article, use this template to generate article-specific banner prompts:\n\n`;

  // Get brand colors and design settings
  const strategySettings = user.strategy_settings;
  const visualDesign = strategySettings?.visualDesign;
  const brandColor1 = visualDesign?.brand_color_1 || '#6366f1';
  const designStyle = visualDesign?.design_style || 'Professional';

  // Template format
  prompt += `### Template Format:\n`;
  prompt += `"Craft a visually appealing ${designStyle.toLowerCase()} image for a feature image for an article titled '[ARTICLE_TITLE]'. `;
  prompt += `The image should use approximately 80% of the main brand color (${brandColor1}) and 20% complementary hues to make the image pop. `;
  prompt += `Do not include any text or characters in the illustration."\n\n`;

  // Brand context
  if (user.company) {
    prompt += `**Brand:** ${user.company}\n`;
  }

  // Add design settings context
  if (visualDesign) {
    prompt += `**Brand Colors:**\n`;
    prompt += `- Primary: ${visualDesign.brand_color_1 || '#6366f1'}\n`;
    if (visualDesign.brand_color_2) {
      prompt += `- Secondary: ${visualDesign.brand_color_2}\n`;
    }
    if (visualDesign.brand_color_3) {
      prompt += `- Accent 1: ${visualDesign.brand_color_3}\n`;
    }
    if (visualDesign.brand_color_4) {
      prompt += `- Accent 2: ${visualDesign.brand_color_4}\n`;
    }

    prompt += `\n**Design Style:** ${visualDesign.design_style || 'Professional'}\n`;
    prompt += `**Visual Mood:** ${visualDesign.visual_mood || 'Professional'}\n`;
    
    if (visualDesign.visual_elements && visualDesign.visual_elements.length > 0) {
      prompt += `**Preferred Elements:** ${visualDesign.visual_elements.join(', ')}\n`;
    }

    if (visualDesign.avoid_elements) {
      prompt += `**Avoid:** ${visualDesign.avoid_elements}\n`;
    }
  }

  // Add website context from analysis
  if (user.website_analysis_data) {
    const websiteData = user.website_analysis_data;
    
    prompt += `\n**Industry Context:**\n`;
    if (websiteData.industry || websiteData.business_type) {
      prompt += `- Industry: ${websiteData.industry || websiteData.business_type}\n`;
    }

    if (websiteData.tone) {
      prompt += `- Brand Tone: ${websiteData.tone}\n`;
    }

    if (websiteData.visual_style) {
      prompt += `- Visual Style: ${websiteData.visual_style}\n`;
    }
  }

  // Add strategy context
  if (strategySettings) {
    prompt += `\n**Content Strategy:**\n`;
    
    if (strategySettings.contentGoal) {
      prompt += `- Content Goal: ${strategySettings.contentGoal}\n`;
    }

    if (strategySettings.audienceProfile) {
      const audience = strategySettings.audienceProfile;
      prompt += `- Target Audience: ${audience.ageGroup || 'General'} audience`;
      if (audience.professionalLevel) {
        prompt += ` (${audience.professionalLevel})`;
      }
      prompt += `\n`;
    }

    if (strategySettings.messageStyle && Array.isArray(strategySettings.messageStyle)) {
      prompt += `- Message Style: ${strategySettings.messageStyle.join(', ')}\n`;
    }
  }

  // Example prompts for different content types
  prompt += `\n## Example Article-Specific Prompts:\n\n`;

  prompt += `### For a Technology Article:\n`;
  prompt += `"Craft a visually appealing ${designStyle.toLowerCase()} image for a feature image for an article titled 'The Future of AI in Business'. `;
  prompt += `The image should use approximately 80% of the main brand color (${brandColor1}) and 20% complementary hues to make the image pop. `;
  prompt += `Do not include any text or characters in the illustration."\n\n`;

  prompt += `### For a Business Strategy Article:\n`;
  prompt += `"Craft a visually appealing ${designStyle.toLowerCase()} image for a feature image for an article titled 'Building Effective Teams in Remote Work'. `;
  prompt += `The image should use approximately 80% of the main brand color (${brandColor1}) and 20% complementary hues to make the image pop. `;
  prompt += `Do not include any text or characters in the illustration."\n\n`;

  prompt += `### For an Educational Article:\n`;
  prompt += `"Craft a visually appealing ${designStyle.toLowerCase()} image for a feature image for an article titled 'Understanding Data Analytics for Beginners'. `;
  prompt += `The image should use approximately 80% of the main brand color (${brandColor1}) and 20% complementary hues to make the image pop. `;
  prompt += `Do not include any text or characters in the illustration."\n\n`;

  // Instructions for implementation
  prompt += `## Implementation Instructions:\n\n`;
  prompt += `1. **For each article**, replace [ARTICLE_TITLE] with the actual article title\n`;
  prompt += `2. **Maintain brand consistency** by always using the specified brand colors\n`;
  prompt += `3. **Adapt the style** to match the article's topic while keeping brand elements\n`;
  prompt += `4. **Use Model-E** as the image generation service\n`;
  prompt += `5. **Image specifications**: 1792x1024 pixels (banner format)\n`;
  prompt += `6. **No text overlay** - text will be added separately\n\n`;

  // Technical notes
  prompt += `## Technical Notes:\n`;
  prompt += `- All prompts are optimized for Model-E image generation\n`;
  prompt += `- Brand colors are automatically included in each prompt\n`;
  prompt += `- Design style adapts based on user's strategy settings\n`;
  prompt += `- Visual elements respect user's preferences and restrictions\n`;
  prompt += `- Images are generated without text for maximum flexibility\n`;

  return prompt;
};

// Helper function to generate article-specific banner prompt
export const generateArticleBannerPrompt = (user: any, articleTitle: string): string => {
  const strategySettings = user.strategy_settings;
  const visualDesign = strategySettings?.visualDesign;
  const brandColor1 = visualDesign?.brand_color_1 || '#6366f1';
  const designStyle = visualDesign?.design_style || 'Professional';

  return `Craft a visually appealing ${designStyle.toLowerCase()} image for a feature image for an article titled '${articleTitle}'. The image should use approximately 80% of the main brand color (${brandColor1}) and 20% complementary hues to make the image pop. Do not include any text or characters in the illustration.`;
};
