
export const generateUserPrompt = (user: any): string => {
  const websiteData = user.website_analysis_data || {};
  const strategySettings = user.strategy_settings || {};
  const brandSettings = user.brand_settings || {};

  // Extract key information
  const websiteUrl = user.wordpress_url || 'Unknown website';
  const companyName = user.company || 'the company';
  const audienceProfile = strategySettings.audienceProfile || 'general audience';
  const contentGoal = strategySettings.contentGoal || 'inform and engage';
  const messageStyle = strategySettings.messageStyle || ['professional'];
  const language = strategySettings.language || 'English';
  const contentDepth = strategySettings.contentDepth || 'medium';
  const communicationStyle = strategySettings.communicationStyle || 'conversational';

  // Website analysis details
  const brandColors = websiteData.brandColors || [];
  const brandPersonality = websiteData.brandPersonality || 'professional';
  const targetAudience = websiteData.targetAudience || audienceProfile;
  const keyTopics = websiteData.keyTopics || [];

  // Build the comprehensive prompt
  const prompt = `# Article Writing Instructions for ${companyName}

## Website & Brand Context
- Website: ${websiteUrl}
- Company: ${companyName}
- Brand Personality: ${brandPersonality}
${brandColors.length > 0 ? `- Brand Colors: ${brandColors.join(', ')}` : ''}

## Content Strategy Settings
- Primary Goal: ${contentGoal}
- Target Audience: ${targetAudience}
- Content Depth: ${contentDepth}
- Communication Style: ${communicationStyle}
- Language: ${language}
- Message Style: ${Array.isArray(messageStyle) ? messageStyle.join(', ') : messageStyle}

${keyTopics.length > 0 ? `## Key Topics to Focus On
${keyTopics.map((topic: string) => `- ${topic}`).join('\n')}` : ''}

## Writing Guidelines

### Tone & Voice
- Write in a ${communicationStyle} tone that reflects the ${brandPersonality} brand personality
- Target content for: ${targetAudience}
- Content depth should be: ${contentDepth}
${Array.isArray(messageStyle) ? `- Incorporate these messaging styles: ${messageStyle.join(', ')}` : ''}

### Content Structure
1. **Compelling Headlines**: Create attention-grabbing titles that align with the content goal of "${contentGoal}"
2. **Engaging Introduction**: Hook readers immediately with relevant, audience-specific content
3. **Well-organized Body**: Structure content logically with clear sections and smooth transitions
4. **Actionable Insights**: Provide practical value that helps readers achieve their goals
5. **Strong Conclusion**: End with clear takeaways and encourage engagement

### SEO & Optimization
- Research and incorporate relevant keywords naturally
- Optimize for search intent while maintaining readability
- Include meta descriptions and proper heading structure
- Ensure content length matches the "${contentDepth}" requirement

### Brand Alignment
- Maintain consistency with ${companyName}'s established voice and values
- Reference the company's expertise and unique value proposition when relevant
- Ensure all content supports the overall business goals

${user.audience_challenges?.length > 0 ? `### Audience Pain Points to Address
${user.audience_challenges.map((challenge: string) => `- ${challenge}`).join('\n')}` : ''}

${user.audience_aspirations ? `### Audience Aspirations
Focus on helping readers achieve: ${user.audience_aspirations}` : ''}

## Publishing Guidelines
${user.wordpress_default_category ? `- Default Category: ${user.wordpress_default_category}` : ''}
- Publishing Mode: ${user.publishing_mode || 'manual'}
${user.automation_status === 'active' ? '- Automation: Active - content will be automatically published' : '- Automation: Manual review required'}

## Special Instructions
- Always fact-check information and cite credible sources
- Ensure content is original and adds unique value
- Consider current trends and industry developments
- Make content shareable and engaging for social media
- Include relevant calls-to-action that align with business objectives

---

Use this prompt as your foundation for creating all articles for ${companyName}. Adapt the specific focus based on the source material (YouTube videos, industry news, etc.) while maintaining these core guidelines.`;

  return prompt;
};
