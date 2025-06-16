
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
  logoUrls?: string[];
  cssColors?: string[];
  brandElements?: string[];
}

export interface WebsiteData extends ScrapedData {}

export interface SeoKeyword {
  keyword: string;
  search_intent?: string;
  estimated_difficulty?: string;
  type?: string;
  priority?: string;
}
