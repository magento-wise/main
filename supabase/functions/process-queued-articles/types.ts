
export interface VideoData {
  video_id: string;
  title: string;
  channel_name: string;
  transcript: string;
  video_url: string;
  views?: number;
  published_at?: string;
  duration?: string;
}

export interface CustomerData {
  id: string;
  email: string;
  full_name: string;
  strategy_settings?: {
    language?: string;
    target_audience?: string;
    content_style?: string;
    seo_keywords?: string[];
  };
  brand_settings?: {
    primary_color?: string;
    secondary_color?: string;
    logo_url?: string;
  };
}

export interface ArticleResult {
  title: string;
  content: string;
  excerpt: string;
  seo_keywords?: string[];
  meta_description?: string;
}

export interface PreviewResult {
  suggested_title: string;
  summary: string;
  strategic_value: string;
  strategic_fit: string;
  estimated_word_count?: number;
}
