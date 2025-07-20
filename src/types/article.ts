// Shared Article types for the application

export type ContentStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'generating' | 'completed' | 'published' | 'failed';

export interface Article {
  id: string;
  title: string;
  content?: string;
  excerpt?: string;
  video_id?: string;
  status: ContentStatus;
  featured_image_url?: string;
  wordpress_post_id?: number;
  created_at: string;
  published_at?: string;
  analytics_data?: {
    strategy_settings_used?: any;
    generation_metadata?: any;
  };
  workflow_stage?: string;
  banner_id?: string;
  customer_id: string;
  enhanced_by?: string;
  enhanced_at?: string;
  // Video info from the view
  video_title?: string;
  video_url?: string;
}

export interface ArticleWithVideoInfo extends Article {
  video_title: string;
  video_url?: string;
  preview_summary?: string;
  strategic_value?: string;
  strategic_fit?: string;
  featured_image_url?: string;
}