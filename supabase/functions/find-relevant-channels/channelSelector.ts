
import { ChannelSuggestion, CategoryType, WebsiteInfo } from './types.ts';
import { VERIFIED_CHANNELS } from './channelDatabase.ts';

export function selectChannelsByCategory(category: CategoryType): ChannelSuggestion[] {
  return VERIFIED_CHANNELS[category] || [];
}

export function selectChannelsByFallback(websiteInfo: WebsiteInfo, userContext?: any): ChannelSuggestion[] {
  console.log('📋 Using intelligent fallback channel selection with user context');
  
  const userText = userContext ? `${userContext.industry || ''} ${userContext.content_preferences || ''}` : '';
  const urlAndInfo = (websiteInfo.url + ' ' + websiteInfo.title + ' ' + websiteInfo.description + ' ' + userText).toLowerCase();
  
  // Real estate keywords
  if (urlAndInfo.includes('real') || urlAndInfo.includes('estate') || urlAndInfo.includes('property') || 
      urlAndInfo.includes('homes') || urlAndInfo.includes('realty') || urlAndInfo.includes('mortgage') ||
      urlAndInfo.includes('listing') || urlAndInfo.includes('broker')) {
    console.log('🏠 Detected real estate business');
    return VERIFIED_CHANNELS.realestate;
  }
  
  // Technology keywords
  else if (urlAndInfo.includes('tech') || urlAndInfo.includes('software') || urlAndInfo.includes('app') || 
           urlAndInfo.includes('digital') || urlAndInfo.includes('code') || urlAndInfo.includes('developer') ||
           urlAndInfo.includes('ai') || urlAndInfo.includes('saas') || urlAndInfo.includes('startup')) {
    console.log('💻 Detected technology business');
    return VERIFIED_CHANNELS.technology;
  }
  
  // Food/Restaurant keywords
  else if (urlAndInfo.includes('food') || urlAndInfo.includes('restaurant') || urlAndInfo.includes('cafe') || 
           urlAndInfo.includes('kitchen') || urlAndInfo.includes('chef') || urlAndInfo.includes('recipe') ||
           urlAndInfo.includes('catering') || urlAndInfo.includes('dining')) {
    console.log('🍽️ Detected food/restaurant business');
    return VERIFIED_CHANNELS.food;
  }
  
  // Fitness keywords
  else if (urlAndInfo.includes('fit') || urlAndInfo.includes('gym') || urlAndInfo.includes('health') || 
           urlAndInfo.includes('workout') || urlAndInfo.includes('exercise') || urlAndInfo.includes('wellness') ||
           urlAndInfo.includes('nutrition') || urlAndInfo.includes('trainer')) {
    console.log('💪 Detected fitness business');
    return VERIFIED_CHANNELS.fitness;
  }
  
  // Running/Sports keywords
  else if (urlAndInfo.includes('run') || urlAndInfo.includes('shoe') || urlAndInfo.includes('athletic') || 
           urlAndInfo.includes('sport') || urlAndInfo.includes('nike') || urlAndInfo.includes('adidas') ||
           urlAndInfo.includes('training') || urlAndInfo.includes('marathon')) {
    console.log('🏃 Detected running/sports business');
    return VERIFIED_CHANNELS.running;
  }
  
  // Default to business channels for everything else
  else {
    console.log('💼 Defaulting to business channels');
    return VERIFIED_CHANNELS.business;
  }
}

export function validateChannels(channels: ChannelSuggestion[]): ChannelSuggestion[] {
  const validatedChannels = channels.filter(channel => {
    const isValidId = channel.channelId && 
                     channel.channelId.startsWith('UC') && 
                     channel.channelId.length === 24 &&
                     /^[a-zA-Z0-9_-]+$/.test(channel.channelId);
    
    if (!isValidId) {
      console.warn(`❌ Invalid channel ID rejected: ${channel.name} - ${channel.channelId}`);
      return false;
    }
    
    console.log(`✅ Valid channel verified: ${channel.name} - ${channel.channelId}`);
    console.log(`🔗 Channel URL: https://www.youtube.com/channel/${channel.channelId}`);
    return true;
  });

  return validatedChannels;
}
