
// Helper functions for generating dynamic content previews

// Tone-based greetings
export const getGreeting = (tone: string, audience: string) => {
  if (!tone) return `Hey ${audience}! 👋`;
  
  if (tone.includes('Professional')) {
    return `Hello ${audience}! 👋`;
  } else if (tone.includes('Friendly')) {
    return `Hey ${audience}! 👋`;
  } else if (tone.includes('Energetic')) {
    return `What's up ${audience}! 🔥👋`;
  } else if (tone.includes('Honest')) {
    return `Real talk, ${audience}... 👋`;
  } else if (tone.includes('Creative')) {
    return `Imagine this, ${audience}... ✨👋`;
  } else if (tone.includes('Caring')) {
    return `Hi there ${audience}, hope you're doing well! 💙`;
  } else {
    return `Hey ${audience}! 👋`;
  }
};

// Goal-based insights
export const getInsight = (goal: string) => {
  const insights: Record<string, string> = {
    'Build trust': 'Share authentic behind-the-scenes content',
    'Sell more': 'Focus on customer success stories and results',
    'Generate leads': 'Provide valuable free resources and tips',
    'Increase engagement': 'Ask questions and encourage interaction',
    'Be known as expert': 'Share industry insights and predictions',
    'Build community': 'Create consistent spaces for conversation',
    'Launch product': 'Build anticipation with sneak peeks',
    'Brand awareness': 'Develop a distinct, memorable style'
  };
  return insights[goal] || 'Create valuable, actionable content';
};

// Interest-based tips
export const getTip = (interest: string) => {
  const tips: Record<string, string> = {
    'Health & Fitness': 'Start with small, sustainable changes',
    'Business Growth': 'Focus on your core customers first',
    'Technology': 'Keep learning and stay updated with trends',
    'Lifestyle': 'Balance is key to long-term success',
    'Education': 'Make complex ideas simple and actionable',
    'Entertainment': 'Consistency builds a loyal audience',
    'Travel': 'Share unique perspectives, not just destinations',
    'Food': 'Tell the story behind each recipe or dish',
    'Finance': 'Break down complex concepts into simple steps',
    'Marketing': 'Test, measure, and adapt your strategies'
  };
  return tips[interest] || 'Consistency beats perfection every time';
};

// Emotion-based encouragement
export const getEncouragement = (emotion: string) => {
  const encouragements: Record<string, string> = {
    'Motivated': 'You\'ve got this! Every expert was once a beginner. 💪',
    'Confident': 'Trust yourself - you have everything you need to succeed! ✨',
    'Inspired': 'Your journey is unique, and that\'s your superpower! 🌟',
    'Empowered': 'You have the power to change your situation! 🚀',
    'Informed': 'Knowledge is power. Keep learning and growing! 📚',
    'Reassured': 'You\'re on the right path. Keep going! 🌈',
    'Connected': 'Remember, we\'re all in this journey together! 🤝',
    'Curious': 'Stay curious and keep asking questions! 🔍'
  };
  return encouragements[emotion] || 'Remember: progress, not perfection! 💪';
};

// Tone-based intro
export const getIntro = (tone: string) => {
  if (!tone) return 'Let me share something that might help:';
  
  if (tone.includes('Professional')) {
    return 'Here\'s what research and industry experts recommend:';
  } else if (tone.includes('Friendly')) {
    return 'Let me share something that changed everything for me:';
  } else if (tone.includes('Energetic')) {
    return 'This is a GAME CHANGER you need to know about:';
  } else if (tone.includes('Honest')) {
    return 'Here\'s the truth about what really works:';
  } else if (tone.includes('Creative')) {
    return 'Here\'s a unique approach worth trying:';
  } else if (tone.includes('Caring')) {
    return 'I found something that might really help you:';
  } else {
    return 'Here\'s what I discovered that might help you:';
  }
};

// Main content generator function
export const generateLivePreview = (data: any) => {
  const {
    targetAudience,
    audienceInterests = [],
    audiencePainPoints = [],
    desiredEmotions = [],
    contentGoals = [],
    callToAction,
    contentTone,
    videoSources = [],
    contentTypes = [],
    postingFrequency,
    desiredAchievements,
    ageRange,
    primaryLocation
  } = data;

  // If no basic info, show default state
  if (!targetAudience && contentGoals.length === 0) {
    return {
      type: 'default',
      content: `🎯 GETTING STARTED

Complete the 3-step wizard to unlock:

✨ AI-powered content generation
📊 Performance analytics  
🎯 Audience targeting
📱 Multi-platform publishing
🔄 Automated scheduling

📋 Setup Progress:
${targetAudience ? '✅' : '⏳'} Target audience defined
${contentGoals.length ? '✅' : '⏳'} Goals & pain points set
${contentTone ? '✅' : '⏳'} Tone & preferences configured

🎯 What happens next:
1. Our AI analyzes trending videos
2. Generates personalized content
3. Optimizes for your audience
4. Schedules across platforms
5. Tracks performance metrics

💡 Pro tip: The more specific your inputs, the better your content will perform!`
    };
  }

  // Get audience value
  const audience = targetAudience || 'amazing people';
  const painPoint = audiencePainPoints[0] || 'wasting time on ineffective strategies';
  const interest = audienceInterests[0] || 'YourNiche';
  const goal = contentGoals[0] || 'Build trust';
  const emotion = desiredEmotions[0] || 'Confident';
  const cta = callToAction || 'What do you think? Let me know below! 👇';
  const achievement = desiredAchievements || 'reach your goals';

  const samplePost = `🎯 SAMPLE POST PREVIEW:

"${getGreeting(contentTone, audience)}

${audiencePainPoints.length > 0 ? `Tired of ${painPoint.toLowerCase()}? You're not alone.` : ''}

${getIntro(contentTone)}

✅ ${getInsight(goal)}
✅ ${getTip(interest)}
✅ Track your progress and celebrate small wins

${desiredEmotions.length > 0 ? getEncouragement(emotion) : 'The key is staying consistent even when progress feels slow.'}

${cta}

#${interest.replace(/\s+/g, '')} #${goal.replace(/\s+/g, '')}"

---

🤖 This is just one example. Our AI will generate unique, varied content based on:
• Latest trending videos from your selected sources${videoSources.length ? ` (${videoSources.slice(0,2).join(', ')})` : ''}
• Your specific audience insights  
• Platform best practices
• Engagement optimization techniques

📊 Expected Performance:
• ${postingFrequency || 'Regular'} posting schedule
• Optimized for ${videoSources.length ? videoSources.join(' & ') : 'selected platforms'}
• Focus on ${contentTypes.length ? contentTypes.join(', ') : 'your chosen content types'}`;

  return {
    type: 'live',
    content: samplePost
  };
};
