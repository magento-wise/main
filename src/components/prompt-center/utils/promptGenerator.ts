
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
  const articleStructure = strategySettings.articleStructure || {};

  // Website analysis details
  const brandColors = websiteData.brandColors || [];
  const brandPersonality = websiteData.brandPersonality || 'professional';
  const targetAudience = websiteData.targetAudience || audienceProfile;
  const keyTopics = websiteData.keyTopics || [];

  // Build the comprehensive prompt
  let prompt = `# Article Writing Instructions for ${companyName}

CRITICAL: ALL CONTENT MUST BE WRITTEN IN ${language.toUpperCase()}. This is non-negotiable.

## Website & Brand Context
- Website: ${websiteUrl}
- Company: ${companyName}
- Brand Personality: ${brandPersonality}
- Content Language: ${language}
${brandColors.length > 0 ? `- Brand Colors: ${brandColors.join(', ')}` : ''}

## Content Strategy Settings
- Primary Goal: ${contentGoal}
- Target Audience: ${typeof targetAudience === 'object' ? JSON.stringify(targetAudience) : targetAudience}
- Content Depth: ${contentDepth}
- Content Length: ${contentLength}
- Communication Style: ${communicationStyle}
- Campaign Strategy: ${campaignStrategy}
- REQUIRED LANGUAGE: ${language}
- Message Style: ${Array.isArray(messageStyle) ? messageStyle.join(', ') : messageStyle}`;

  // Add article structure requirements if enabled
  if (articleStructure.structureEnabled && articleStructure.sections?.length > 0) {
    prompt += `

## Article Structure Requirements
IMPORTANT: Follow this exact structure when creating articles:

### Required Article Sections (in order):`;

    const enabledSections = articleStructure.sections
      .filter(section => section.enabled)
      .sort((a, b) => a.order - b.order);

    enabledSections.forEach((section, index) => {
      prompt += `

${index + 1}. **${section.title}**${section.required ? ' (REQUIRED)' : ' (OPTIONAL)'}
   - ${section.description}`;
    });

    if (articleStructure.template) {
      prompt += `

### Template Style: ${articleStructure.template}
Follow the conventions and best practices associated with this template type.`;
    }

    prompt += `

### Structure Guidelines:
- Each section should flow naturally into the next
- Maintain consistency with the defined order
- Required sections MUST be included in every article
- Optional sections can be included based on content relevance
- Write all sections in ${language}`;
  }

  // Add LLMO optimization if enabled
  if (enableLLMO) {
    prompt += `

## LLMO (Large Language Model Optimization) - ENABLED
CRITICAL: This content must be optimized for AI quotability and inclusion in responses from ChatGPT, Bing Copilot, and Perplexity.
IMPORTANT: All content must still be written in ${language}.

### LLMO Requirements:
- Include natural brand mentions (2-3 times per article)
- Structure content for maximum AI quotability
- Use expert-tone language suitable for professional guidance
- Include FAQ sections for common user queries
- Add comparison frameworks and solution spotlights
- Create sections like "Why this matters", "Top considerations", "Solution spotlight"
- Format content to be easily extractable by AI systems
- Use authoritative language that positions ${companyName} as an industry expert
- ALL TEXT MUST BE IN ${language}`;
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

  // Key Topics (if available)
  if (keyTopics.length > 0) {
    prompt += `

## Key Topics to Focus On
${keyTopics.map((topic: string) => `- ${topic}`).join('\n')}`;
  }

  prompt += `

## Writing Guidelines

### MANDATORY LANGUAGE REQUIREMENT
- ALL content MUST be written in ${language}
- Titles, headings, body text, conclusions - everything in ${language}
- Do NOT mix languages under any circumstances

### Tone & Voice
- Write in a ${communicationStyle} tone that reflects the ${brandPersonality} brand personality
- Target content for: ${typeof targetAudience === 'object' ? audienceProfile.professionalLevel || 'professionals' : targetAudience}
- Content depth should be: ${contentDepth}
- Content length should be: ${contentLength}
${Array.isArray(messageStyle) ? `- Incorporate these messaging styles: ${messageStyle.join(', ')}` : ''}

### Content Structure & Strategy
- Campaign Approach: ${campaignStrategy}
- Primary Content Goal: ${contentGoal}
- Language: ${language} (MANDATORY)`;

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
1. **Compelling Headlines**: Create attention-grabbing titles in ${language}
2. **Engaging Introduction**: Hook readers immediately with relevant, audience-specific content in ${language}
3. **Well-organized Body**: Structure content logically with clear sections and smooth transitions in ${language}
4. **Actionable Insights**: Provide practical value that helps readers achieve their goals in ${language}
5. **Strong Conclusion**: End with clear takeaways and encourage engagement in ${language}

### SEO & Optimization
- Research and incorporate relevant keywords naturally in ${language}
- Optimize for search intent while maintaining readability in ${language}
- Include meta descriptions and proper heading structure in ${language}
- Ensure content length matches the "${contentLength}" requirement

### Brand Alignment
- Maintain consistency with ${companyName}'s established voice and values
- Reference the company's expertise and unique value proposition when relevant
- Ensure all content supports the overall business goals
- Write everything in ${language}`;

  // Add audience challenges and aspirations if available
  if (user.audience_challenges?.length > 0) {
    prompt += `

### Audience Pain Points to Address (in ${language})
${user.audience_challenges.map((challenge: string) => `- ${challenge}`).join('\n')}`;
  }

  if (user.audience_aspirations) {
    prompt += `

### Audience Aspirations (write in ${language})
Focus on helping readers achieve: ${user.audience_aspirations}`;
  }

  // Add custom instructions if provided
  if (customPrompt && customPrompt.trim()) {
    prompt += `

## Custom Content Instructions
${customPrompt}
REMINDER: Still write everything in ${language} unless the custom instructions specifically override this.`;
  }

  prompt += `

## Publishing Guidelines
${user.wordpress_default_category ? `- Default Category: ${user.wordpress_default_category}` : ''}
- Publishing Mode: ${user.publishing_mode || 'manual'}
- Content Language: ${language}
${user.automation_status === 'active' ? '- Automation: Active - content will be automatically published' : '- Automation: Manual review required'}

## Quality Standards
- Always fact-check information and cite credible sources
- Ensure content is original and adds unique value
- Consider current trends and industry developments
- Make content shareable and engaging for social media
- Include relevant calls-to-action that align with business objectives
- Maintain ${language} language throughout (MANDATORY)
- Follow ${communicationStyle} communication style consistently${articleStructure.structureEnabled ? '\n- Adhere to the defined article structure requirements' : ''}

## FINAL REMINDER
EVERYTHING you write must be in ${language}. Do not write in English or any other language unless specifically asked to do so in the custom instructions.${articleStructure.structureEnabled ? `\n\nIMPORTANT: Follow the article structure requirements defined above. Each section should be clearly identifiable and flow logically into the next.` : ''}

---

Use this prompt as your foundation for creating all articles for ${companyName}. Adapt the specific focus based on the source material (YouTube videos, industry news, etc.) while maintaining these core guidelines and strategy settings. Remember: ALL CONTENT IN ${language}.`;

  return prompt;
};
