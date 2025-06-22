
import { ChannelSuggestion, CategoryType, WebsiteInfo } from './types.ts';
import { VERIFIED_CHANNELS } from './channelDatabase.ts';

export function selectChannelsByCategory(category: CategoryType): ChannelSuggestion[] {
  return VERIFIED_CHANNELS[category] || [];
}

export function selectChannelsByFallback(websiteInfo: WebsiteInfo): ChannelSuggestion[] {
  console.log('📋 Using fallback channel selection');
  
  const urlAndInfo = (websiteInfo.url + ' ' + websiteInfo.title + ' ' + websiteInfo.description).toLowerCase();
  
  if (urlAndInfo.includes('run') || urlAndInfo.includes('shoe') || urlAndInfo.includes('athletic') || 
      urlAndInfo.includes('sport') || urlAndInfo.includes('nike') || urlAndInfo.includes('adidas') ||
      urlAndInfo.includes('fitness') || urlAndInfo.includes('training')) {
    return VERIFIED_CHANNELS.running;
  } else if (urlAndInfo.includes('gym') || urlAndInfo.includes('health') || 
             urlAndInfo.includes('workout') || urlAndInfo.includes('exercise')) {
    return VERIFIED_CHANNELS.fitness;
  } else {
    // Default to business channels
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
