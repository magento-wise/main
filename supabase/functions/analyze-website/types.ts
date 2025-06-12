
export interface ScrapedData {
  title: string;
  metaDescription: string;
  metaKeywords: string;
  headings: {
    h1: string[];
    h2: string[];
    h3: string[];
  };
  paragraphs: string[];
  ctaButtons: string[];
  domain: string;
  wordCount: number;
  isBasicAnalysis?: boolean;
}

export interface CustomerInfo {
  id: string;
  full_name?: string;
  strategy_settings?: any;
}

export interface SeoKeyword {
  keyword: string;
  type: 'primary' | 'secondary' | 'long-tail';
  search_intent: 'informational' | 'commercial' | 'transactional' | 'navigational';
  priority: 'high' | 'medium' | 'low';
  estimated_difficulty: 'easy' | 'medium' | 'hard';
}

export interface GeneratedStrategy {
  content_goals: string[];
  target_audience: string;
  tone_style: string[];
  content_topics: string[];
  call_to_actions: string[];
  brand_colors: {
    primary: string;
    secondary: string;
  };
  visual_style: string;
  industry: string;
  company_name: string;
  key_services: string[];
  seo_keywords: SeoKeyword[];
  confidence_score: number;
  analysis_metadata?: {
    analyzed_at: string;
    word_count: number;
    is_basic_analysis: boolean;
    confidence_factors: {
      content_richness: string;
      cta_presence: string;
      analysis_type: string;
    };
  };
  is_fallback?: boolean;
}
