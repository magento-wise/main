
export interface VideoData {
  video_id: string;
  title: string;
  channel_name: string;
  transcript: string;
  video_url?: string;
}

export interface CustomerData {
  id: string;
  email: string;
  strategy_settings?: any;
  brand_settings?: any;
  website_analysis_data?: any;
  wordpress_url?: string;
  company?: string;
}
