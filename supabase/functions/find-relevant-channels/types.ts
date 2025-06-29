
export interface ChannelSuggestion {
  name: string;
  channelId: string;
  description: string;
  category: string;
  relevanceScore: number;
  reason: string;
}

export interface WebsiteInfo {
  url: string;
  title: string;
  description: string;
}

export type CategoryType = 'running' | 'fitness' | 'business' | 'realestate' | 'technology' | 'food';
