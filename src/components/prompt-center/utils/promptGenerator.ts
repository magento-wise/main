
import { fetchLatestClaudePrompt } from './promptApiClient';

export const generateEnhancedUserPrompt = async (user: any, seoKeywords: any[] = []): Promise<string> => {
  // Try to get the latest Claude Enhancement Prompt from database
  const latestClaudePrompt = await fetchLatestClaudePrompt();
  
  // Always generate the platform prompt to preserve intelligence
  console.log('📋 Generating enhanced prompt with platform intelligence');
  
  const websiteData = user.website_analysis_data || {};
  const strategySettings = user.strategy_settings || {};
  const brandSettings = user.brand_settings || {};

  // Extract key information with safe fallbacks
  const companyName = user.company || 'the company';
  const language = strategySettings.language || 'English';
  const audienceProfile = strategySettings.audienceProfile || {};
  const contentGoal = strategySettings.contentGoal || 'inform and engage audience';
  const messageStyle = strategySettings.messageStyle || ['professional'];
  const contentDepth = strategySettings.contentDepth || 'medium';
  const communicationStyle = strategySettings.communicationStyle || 'conversational and professional';
  const campaignStrategy = strategySettings.campaignStrategy || 'standalone';
  const contentLength = strategySettings.contentLength || 'medium';
  const customPrompt = strategySettings.customPrompt || '';
  const enableLLMO = strategySettings.enableLLMO || false;
  const articleStructure = strategySettings.articleStructure || {};

  // Website analysis details
  const brandPersonality = websiteData.brandPersonality || brandSettings.brand_personality || 'Professional and approachable';
  const brandVoice = brandSettings.brand_voice || websiteData.tone_of_voice || 'Expert but accessible';
  const industry = websiteData.industry || strategySettings.industry || 'Business';
  const keyMessages = brandSettings.key_messages || [];
  const companyValues = websiteData.company_values || [];
  const targetAudience = websiteData.targetAudience || audienceProfile;

  // Build the enhanced prompt using template-like structure
  let prompt = `# Enhanced Article Writing Instructions for ${companyName}

CRITICAL: ALL CONTENT MUST BE WRITTEN IN ${language}.

## 🏢 Core Business & Brand Context
- **Company**: ${companyName}`;
  
  if (user.wordpress_url) {
    prompt += `\n- **Website**: ${user.wordpress_url}`;
  }
  
  prompt += `
- **Industry**: ${industry}
- **Brand Personality**: ${brandPersonality}
- **Brand Voice**: ${brandVoice}`;

  if (keyMessages.length > 0) {
    prompt += `\n- **Key Messages**: \n${keyMessages.map(msg => `  - ${msg}`).join('\n')}`;
  }

  if (companyValues.length > 0) {
    prompt += `\n- **Company Values**: \n${companyValues.map(value => `  - ${value}`).join('\n')}`;
  }

  prompt += `
- **Plan Type**: ${user.plan || 'standard'}${user.auto_enhance ? ' (Auto-Enhancement Enabled)' : ''}

## 👥 Target Audience Profile
- **Primary Audience**: ${typeof targetAudience === 'object' ? audienceProfile.professionalLevel || 'business professionals' : targetAudience}`;

  if (audienceProfile.ageGroup) {
    prompt += `\n- **Demographics**: 
  - Age Group: ${audienceProfile.ageGroup}`;
    
    if (audienceProfile.professionalLevel) prompt += `\n  - Professional Level: ${audienceProfile.professionalLevel}`;
    if (audienceProfile.education) prompt += `\n  - Education Level: ${audienceProfile.education}`;
    if (audienceProfile.techSavviness) prompt += `\n  - Tech Savviness: ${audienceProfile.techSavviness}`;
    if (audienceProfile.incomeLevel) prompt += `\n  - Income Level: ${audienceProfile.incomeLevel}`;
    if (audienceProfile.companySize) prompt += `\n  - Company Size: ${audienceProfile.companySize}`;
  }

  prompt += `

## 🎯 Content Strategy Settings
- **Primary Goal**: ${contentGoal}`;
  
  if (strategySettings.contentTypes) prompt += `\n- **Content Types**: ${strategySettings.contentTypes}`;
  
  prompt += `
- **Content Tone**: ${communicationStyle}`;
  
  if (contentDepth) prompt += `\n- **Content Depth**: ${contentDepth}`;
  if (contentLength) prompt += `\n- **Content Length**: ${contentLength}`;
  if (messageStyle) prompt += `\n- **Message Style**: ${Array.isArray(messageStyle) ? messageStyle.join(', ') : messageStyle}`;
  if (campaignStrategy) prompt += `\n- **Campaign Strategy**: ${campaignStrategy}`;
  
  prompt += `
- **Quality Level**: ${strategySettings.qualityLevel || 'standard'}`;

  // Add audience challenges and aspirations
  if (user.audience_challenges?.length > 0) {
    prompt += `

## 🎪 Audience Pain Points & Aspirations
### Key Challenges to Address (in ${language}):
${user.audience_challenges.map(challenge => `- ${challenge}`).join('\n')}`;
  }

  if (user.audience_aspirations) {
    prompt += `

### Audience Aspirations (write in ${language}):
Focus on helping readers achieve: ${user.audience_aspirations}`;
  }

  // Add SEO keywords if provided
  if (seoKeywords?.length > 0) {
    prompt += `

## 📊 SEO & Keywords Integration
### Target Keywords (Primary & Secondary):
${seoKeywords.map(keyword => `- ${keyword.keyword_text} (${keyword.keyword_type}${keyword.search_intent ? ` - ${keyword.search_intent}` : ''})`).join('\n')}`;
  }

  prompt += `

## 🔧 Technical Settings
- **Publishing Mode**: ${user.publishing_mode || 'manual review'}`;
  
  if (user.wordpress_default_category) prompt += `\n- **Default WordPress Category**: ${user.wordpress_default_category}`;
  if (user.automation_status) prompt += `\n- **Automation Status**: ${user.automation_status}`;
  
  prompt += `
- **SEO Focus**: ${strategySettings.seoOptimization ? 'HIGH - Optimize for search engines' : 'STANDARD - Basic optimization'}`;

  // Add LLMO optimization if enabled
  if (enableLLMO) {
    prompt += `

## 🤖 LLMO (Large Language Model Optimization) - ENABLED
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

  // Add article structure requirements if enabled
  if (articleStructure.structureEnabled && articleStructure.sections?.length > 0) {
    prompt += `

## 📋 Article Structure Requirements
IMPORTANT: Follow this exact structure when creating articles:

### Required Article Sections (in order):`;

    const enabledSections = articleStructure.sections
      .filter(section => section.enabled)
      .sort((a, b) => a.order - b.order);

    enabledSections.forEach((section, index) => {
      prompt += `
${index + 1}. **${section.title}**${section.required ? ' (REQUIRED)' : ' (OPTIONAL)'}`;
      if (section.description) prompt += `\n   - ${section.description}`;
    });

    if (articleStructure.template) {
      prompt += `

### Template Style: ${articleStructure.template}
Follow the conventions and best practices associated with this template type.`;
    }
  }

  prompt += `

## ✍️ Writing Guidelines

### MANDATORY LANGUAGE REQUIREMENT
- ALL content MUST be written in ${language}
- Titles, headings, body text, conclusions - everything in ${language}
- Do NOT mix languages under any circumstances

### Tone & Voice Implementation
- Write in a ${communicationStyle} tone that reflects the ${brandPersonality} brand personality
- Target content for: ${typeof targetAudience === 'object' ? audienceProfile.professionalLevel || 'business professionals' : targetAudience}`;
  
  if (contentDepth) prompt += `\n- Content depth should be: ${contentDepth}`;
  if (contentLength) prompt += `\n- Content length should be: ${contentLength}`;
  if (messageStyle) prompt += `\n- Message style: ${Array.isArray(messageStyle) ? messageStyle.join(', ') : messageStyle}`;

  prompt += `

### Content Goals Focus
**Primary Content Goal: ${contentGoal}**`;

  // Add specific goal-based instructions
  const goalInstructions = {
    'brandBuilding': `
    - Focus on storytelling, authority building, and establishing trust
    - Include company expertise and unique value propositions  
    - Build brand recognition through consistent messaging`,
    'leadGeneration': `
    - Include clear, compelling calls-to-action
    - Focus on conversion optimization
    - Highlight benefits and solutions that drive action`,
    'seoFocus': `
    - Prioritize keyword optimization and search engine visibility
    - Include relevant keywords naturally throughout content
    - Optimize for search intent and user queries`,
    'communityBuilding': `
    - Encourage engagement and interaction
    - Ask questions and invite participation
    - Build connections with the audience`,
    'education': `
    - Provide valuable teaching content and how-to guidance
    - Include step-by-step instructions where relevant
    - Focus on practical, actionable insights`
  };

  if (goalInstructions[contentGoal]) {
    prompt += goalInstructions[contentGoal];
  } else {
    prompt += `
    - Create valuable, engaging content that serves the audience
    - Focus on providing practical insights and actionable advice
    - Build trust and authority through helpful information`;
  }

  // Add quality level standards
  prompt += `

### Quality Level Standards: ${strategySettings.qualityLevel || 'Standard'}`;

  const qualityLevel = strategySettings.qualityLevel || 'standard';
  if (qualityLevel === 'premium') {
    prompt += `
#### Premium Quality Requirements:
- Include 5-7 actionable takeaways
- Add specific examples and case studies
- Include industry statistics and data points
- Provide detailed implementation frameworks
- Add expert insights and advanced strategies`;
  } else if (qualityLevel === 'standard') {
    prompt += `
#### Standard Quality Requirements:
- Include 3-4 actionable takeaways
- Add practical examples
- Include relevant data points
- Provide clear implementation steps`;
  } else {
    prompt += `
#### Quality Requirements:
- Include 2-3 actionable takeaways
- Add practical examples
- Provide clear, helpful guidance`;
  }

  prompt += `

### Content Format Guidelines
1. **Compelling Headlines**: Create attention-grabbing titles in ${language}
2. **Engaging Introduction**: Hook readers immediately with relevant, audience-specific content
3. **Well-organized Body**: Structure content logically with clear sections and smooth transitions
4. **Actionable Insights**: Provide practical value that helps readers achieve their goals
5. **Strong Conclusion**: End with clear takeaways and encourage engagement`;

  // Add brand message integration
  if (keyMessages.length > 0) {
    prompt += `

### Brand Message Integration
**Weave in these key messages naturally:**
${keyMessages.map(msg => `- ${msg}`).join('\n')}`;
  }

  // Add value alignment
  if (companyValues.length > 0) {
    prompt += `

### Value Alignment
**Reflect these company values:**
${companyValues.map(value => `- ${value}`).join('\n')}`;
  }

  prompt += `

## 🚀 Content Enhancement Directives

### Industry-Specific Adaptation`;
  
  if (industry && industry !== 'Business') {
    prompt += `
- Use terminology and examples specific to ${industry}
- Reference industry trends, challenges, and opportunities
- Include industry-relevant metrics and benchmarks`;
  } else {
    prompt += `
- Use professional business terminology appropriate for the audience
- Reference general business trends and opportunities
- Include relevant metrics and examples`;
  }

  prompt += `

### SEO Optimization Strategy
- Research and incorporate target keywords naturally in ${language}
- Optimize for search intent while maintaining readability
- Include meta descriptions and proper heading structure
- Structure for featured snippets when possible
- Add internal linking opportunities`;

  if (strategySettings.ctaStyle) {
    prompt += `

### CTA Integration
**CTA Style**: ${strategySettings.ctaStyle}
- Integrate calls-to-action that match this style
- Align with content goals: ${contentGoal}`;
  }

  prompt += `

## 📤 Publishing Guidelines`;
  
  if (user.wordpress_default_category) prompt += `\n- **Category**: ${user.wordpress_default_category}`;
  
  prompt += `
- **Publishing Mode**: ${user.publishing_mode || 'manual review'}
- **Content Language**: ${language}`;
  
  if (user.automation_status) {
    prompt += `\n- **Automation**: ${user.automation_status === 'active' ? 'Active - content will be automatically published' : 'Manual review required'}`;
  }

  // Add custom instructions if provided
  if (customPrompt && customPrompt.trim()) {
    prompt += `

## 🎨 Custom Content Instructions
${customPrompt}
REMINDER: Still write everything in ${language} unless the custom instructions specifically override this.`;
  }

  prompt += `

## ⭐ Quality Standards & Final Checks
- Always fact-check information and cite credible sources
- Ensure content is original and adds unique value
- Consider current trends and industry developments  
- Make content shareable and engaging for social media
- Include relevant calls-to-action that align with business objectives
- Maintain ${language} language throughout (MANDATORY)
- Follow ${communicationStyle} communication style consistently`;
  
  if (articleStructure.structureEnabled) {
    prompt += `\n- Adhere to the defined article structure requirements`;
  }

  prompt += `

## 🎯 Success Metrics
The final article should feel like it was written specifically for ${companyName}'s ${typeof targetAudience === 'object' ? audienceProfile.professionalLevel || 'target audience' : targetAudience}, addressing their unique challenges while helping them achieve their aspirations, all delivered in a tone that perfectly reflects the brand personality and serves the defined content goals.

**Quality Check**: Does this article sound like it could ONLY come from ${companyName} and serve their specific audience? If not, increase personalization.

---

## 📝 Article Input Processing
**Original Title**: {{article.title}}
**Source Content**: {{article.content}}

Transform the source content using ALL the guidelines above, ensuring every element reflects ${companyName}'s unique brand, audience, and strategy settings. Write entirely in ${language}.`;

  // Combine with custom Claude prompt if it exists (merge instead of override)
  if (latestClaudePrompt && latestClaudePrompt.trim()) {
    console.log('📋 Combining custom Claude prompt with platform intelligence');
    prompt += `

---

## 🎯 CUSTOM ENHANCEMENT INSTRUCTIONS

**IMPORTANT**: The following custom instructions should be applied ON TOP OF all the platform guidelines above. These enhance rather than replace the existing requirements:

${latestClaudePrompt}

**CRITICAL REMINDER**: 
- Apply these custom instructions while maintaining ALL the platform requirements above
- Language requirement still applies: Write everything in ${language}
- All branding, SEO, and strategy settings remain active
- Custom instructions enhance the platform intelligence, they don't replace it`;
  }

  return prompt;
};

// Keep backward compatibility with async function
export const generateUserPrompt = async (user: any, seoKeywords: any[] = []): Promise<string> => {
  return await generateEnhancedUserPrompt(user, seoKeywords);
};
