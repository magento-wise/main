
import { WebsiteInfo } from './types.ts';

export async function scrapeWebsiteInfo(websiteUrl: string): Promise<WebsiteInfo> {
  const websiteInfo: WebsiteInfo = {
    url: websiteUrl,
    title: 'N/A',
    description: 'N/A'
  };

  try {
    console.log('🌐 Attempting to scrape website:', websiteUrl);
    
    const response = await fetch(websiteUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });
    
    if (response.ok) {
      const html = await response.text();
      const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
      const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*>/i);
      
      if (titleMatch) {
        websiteInfo.title = titleMatch[1];
      }
      
      if (descMatch) {
        websiteInfo.description = descMatch[1];
      }
      
      console.log('✅ Website scraping successful');
    } else {
      console.log('⚠️ Website scraping failed with status:', response.status);
    }
  } catch (error) {
    console.log('❌ Website scraping error:', error);
  }

  console.log('📄 Website info extracted:', websiteInfo);
  return websiteInfo;
}
