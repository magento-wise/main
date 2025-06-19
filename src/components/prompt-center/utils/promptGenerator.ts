
export const generateUserPrompt = (user: any): string => {
  const websiteData = user.website_analysis_data || {};
  const strategySettings = user.strategy_settings || {};
  const brandSettings = user.brand_settings || {};

  // Extract key information
  const websiteUrl = user.wordpress_url || 'Unknown website';
  const companyName = user.company || 'the company';
  const audienceProfile = strategySettings.audienceProfile || {};
  const contentGoal = strategySettings.contentGoal || 'inform and engage';
  const messageStyle = strategySettings.messageStyle || ['professional'];
  const language = strategySettings.language || 'English';
  const contentDepth = strategySettings.contentDepth || 'medium';
  const communicationStyle = strategySettings.communicationStyle || 'conversational';
  const campaignStrategy = strategySettings.campaignStrategy || 'standalone';
  const contentLength = strategySettings.contentLength || 'medium';
  const customPrompt = strategySettings.customPrompt || '';
  const enableLLMO = strategySettings.enableLLMO || false;
  const visualDesign = strategySettings.visualDesign || {};

  // Website analysis details
  const brandColors = websiteData.brandColors || [];
  const brandPersonality = websiteData.brandPersonality || 'professional';
  const targetAudience = websiteData.targetAudience || audienceProfile;
  const keyTopics = websiteData.keyTopics || [];

  // Build the comprehensive prompt
  let prompt = `# Article Writing Instructions for ${companyName}

## Website & Brand Context
- Website: ${websiteUrl}
- Company: ${companyName}
- Brand Personality: ${brandPersonality}
${brandColors.length > 0 ? `- Brand Colors: ${brandColors.join(', ')}` : ''}

## Content Strategy Settings
- Primary Goal: ${contentGoal}
- Target Audience: ${typeof targetAudience === 'object' ? JSON.stringify(targetAudience) : targetAudience}
- Content Depth: ${contentDepth}
- Content Length: ${contentLength}
- Communication Style: ${communicationStyle}
- Campaign Strategy: ${campaignStrategy}
- Language: ${language}
- Message Style: ${Array.isArray(messageStyle) ? messageStyle.join(', ') : messageStyle}`;

  // Add LLMO optimization if enabled
  if (enableLLMO) {
    prompt += `

## LLMO (Large Language Model Optimization) - ENABLED
CRITICAL: This content must be optimized for AI quotability and inclusion in responses from ChatGPT, Bing Copilot, and Perplexity.

### LLMO Requirements:
- Include natural brand mentions (2-3 times per article)
- Structure content for maximum AI quotability
- Use expert-tone language suitable for professional guidance
- Include FAQ sections for common user queries
- Add comparison frameworks and solution spotlights
- Create sections like "Why this matters", "Top considerations", "Solution spotlight"
- Format content to be easily extractable by AI systems
- Use authoritative language that positions ${companyName} as an industry expert`;
  }

  // Audience Demographics (if configured)
  if (audienceProfile && typeof audienceProfile === 'object' && Object.keys(audienceProfile).length > 0) {
    prompt += `

## Target Audience Demographics
- Age Group: ${audienceProfile.ageGroup || 'Mixed'}
- Gender Focus: ${audienceProfile.genderFocus || 'Neutral'}
- Income Level: ${audienceProfile.incomeLevel || 'Mixed'}
- Education Level: ${audienceProfile.education || 'Mixed'}
- Professional Level: ${audienceProfile.professionalLevel || 'Mixed'}
- Company Size: ${audienceProfile.companySize || 'Mixed'}
- Tech Savviness: ${audienceProfile.techSavviness || 'Comfortable'}
- Lifestyle: ${audienceProfile.lifestyle || 'Balanced'}`;
  }

  // Visual Design & Brand Colors (if configured)
  if (visualDesign && Object.keys(visualDesign).length > 0) {
    prompt += `

## Visual Design & Brand Identity
${visualDesign.brand_color_1 ? `- Primary Brand Color: ${visualDesign.brand_color_1}` : ''}
${visualDesign.brand_color_2 ? `- Secondary Brand Color: ${visualDesign.brand_color_2}` : ''}
${visualDesign.brand_color_3 ? `- Accent Color: ${visualDesign.brand_color_3}` : ''}
${visualDesign.design_style ? `- Design Style: ${visualDesign.design_style}` : ''}
${visualDesign.visual_mood ? `- Visual Mood: ${visualDesign.visual_mood}` : ''}
${visualDesign.business_industry ? `- Industry: ${visualDesign.business_industry}` : ''}
${visualDesign.brand_color_usage ? `- Color Usage Guidelines: ${visualDesign.brand_color_usage}` : ''}
${visualDesign.visual_elements && visualDesign.visual_elements.length > 0 ? `- Visual Elements: ${visualDesign.visual_elements.join(', ')}` : ''}`;
  }

  // Key Topics (if available)
  if (keyTopics.length > 0) {
    prompt += `

## Key Topics to Focus On
${keyTopics.map((topic: string) => `- ${topic}`).join('\n')}`;
  }

  prompt += `

## Writing Guidelines

### Tone & Voice
- Write in a ${communicationStyle} tone that reflects the ${brandPersonality} brand personality
- Target content for: ${typeof targetAudience === 'object' ? audienceProfile.professionalLevel || 'professionals' : targetAudience}
- Content depth should be: ${contentDepth}
- Content length should be: ${contentLength}
${Array.isArray(messageStyle) ? `- Incorporate these messaging styles: ${messageStyle.join(', ')}` : ''}

### Content Structure & Strategy
- Campaign Approach: ${campaignStrategy}
- Primary Content Goal: ${contentGoal}`;

  // Add specific goal-based instructions
  const goalInstructions = {
    'brandBuilding': '- Focus on storytelling, authority building, and establishing trust\n- Include company expertise and unique value propositions\n- Build brand recognition through consistent messaging',
    'leadGeneration': '- Include clear, compelling calls-to-action\n- Focus on conversion optimization\n- Highlight benefits and solutions that drive action',
    'seoFocus': '- Prioritize keyword optimization and search engine visibility\n- Include relevant keywords naturally throughout content\n- Optimize for search intent and user queries',
    'communityBuilding': '- Encourage engagement and interaction\n- Ask questions and invite participation\n- Build connections with the audience',
    'education': '- Provide valuable teaching content and how-to guidance\n- Include step-by-step instructions where relevant\n- Focus on practical, actionable insights'
  };

  if (goalInstructions[contentGoal]) {
    prompt += `\n${goalInstructions[contentGoal]}`;
  }

  prompt += `

### Content Format Guidelines
1. **Compelling Headlines**: Create attention-grabbing titles that align with the content goal
2. **Engaging Introduction**: Hook readers immediately with relevant, audience-specific content
3. **Well-organized Body**: Structure content logically with clear sections and smooth transitions
4. **Actionable Insights**: Provide practical value that helps readers achieve their goals
5. **Strong Conclusion**: End with clear takeaways and encourage engagement

### SEO & Optimization
- Research and incorporate relevant keywords naturally
- Optimize for search intent while maintaining readability
- Include meta descriptions and proper heading structure
- Ensure content length matches the "${contentLength}" requirement

### Brand Alignment
- Maintain consistency with ${companyName}'s established voice and values
- Reference the company's expertise and unique value proposition when relevant
- Ensure all content supports the overall business goals`;

  // Add audience challenges and aspirations if available
  if (user.audience_challenges?.length > 0) {
    prompt += `

### Audience Pain Points to Address
${user.audience_challenges.map((challenge: string) => `- ${challenge}`).join('\n')}`;
  }

  if (user.audience_aspirations) {
    prompt += `

### Audience Aspirations
Focus on helping readers achieve: ${user.audience_aspirations}`;
  }

  // Add custom instructions if provided
  if (customPrompt && customPrompt.trim()) {
    prompt += `

## Custom Content Instructions
${customPrompt}`;
  }

  prompt += `

## Publishing Guidelines
${user.wordpress_default_category ? `- Default Category: ${user.wordpress_default_category}` : ''}
- Publishing Mode: ${user.publishing_mode || 'manual'}
${user.automation_status === 'active' ? '- Automation: Active - content will be automatically published' : '- Automation: Manual review required'}

## Quality Standards
- Always fact-check information and cite credible sources
- Ensure content is original and adds unique value
- Consider current trends and industry developments
- Make content shareable and engaging for social media
- Include relevant calls-to-action that align with business objectives
- Maintain ${language} language throughout
- Follow ${communicationStyle} communication style consistently

---

Use this prompt as your foundation for creating all articles for ${companyName}. Adapt the specific focus based on the source material (YouTube videos, industry news, etc.) while maintaining these core guidelines and strategy settings.`;

  return prompt;
};
