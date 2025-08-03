
export interface Integration {
  id: string;
  name: string;
  type: 'openai' | 'anthropic' | 'gemini' | 'deepseek' | 'xai' | 'resend';
  apiKey: string;
  createdAt: Date;
}

export interface WordPressSettings {
  wordpress_url: string;
  wordpress_username: string;
  wordpress_password: string;
  wordpress_default_category: string;
  publishing_mode: 'automatic' | 'manual';
  automation_status: 'active' | 'inactive';
  company: string;
}

export interface AdvancedPublishingSettings {
  defaultAuthor: string;
  defaultStatus: string;
  featuredImageEnabled: boolean;
  seoFieldsEnabled: boolean;
  customFields: string;
  publishingFrequency: string;
  timeZone: string;
  bulkScheduleEnabled: boolean;
}
