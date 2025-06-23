
import { ScrapedData } from './types.ts';
import { extractBetween, extractMetaContent, extractAllMatches, cleanHtml } from './utils.ts';
import { createBasicAnalysisFromUrl } from './basic-analysis.ts';
import { extractLogoUrls } from './logo-extractor.ts';
import { extractCssColors } from './color-extractor.ts';
import { extractBrandElements, extractBrandAssociatedColors } from './brand-extractor.ts';

// Export the basic analysis function for backwards compatibility
export { createBasicAnalysisFromUrl };

// Website scraping function with enhanced brand detection
export async function scrapeWebsiteContent(url: string): Promise<ScrapedData> {
  const userAgents = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.1 Safari/605.1.15',
    'Mozilla/5.0 (compatible; AuthorityRank/1.0; +https://authorityrank.app)'
  ];

  let lastError;

  // Try different user agents
  for (const userAgent of userAgents) {
    try {
      console.log(`Trying to fetch with user agent: ${userAgent.substring(0, 50)}...`);
      
      const response = await fetch(url, {
        headers: {
          'User-Agent': userAgent,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate',
          'DNT': '1',
          'Connection': 'keep-alive',
          'Upgrade-Insecure-Requests': '1',
        },
        redirect: 'follow'
      });

      if (response.ok) {
        console.log(`✅ Successfully fetched with status: ${response.status}`);
        const html = await response.text();
        return parseHtmlContent(html, url);
      } else {
        lastError = new Error(`HTTP ${response.status}: ${response.statusText}`);
        console.log(`❌ Failed with status ${response.status}, trying next user agent...`);
      }
    } catch (error) {
      lastError = error;
      console.log(`❌ Request failed: ${error.message}, trying next user agent...`);
    }
  }

  // If all attempts failed, throw the last error
  throw lastError || new Error('All scraping attempts failed');
}

function parseHtmlContent(html: string, url: string): ScrapedData {
  // Basic HTML parsing without external libraries
  const title = extractBetween(html, '<title>', '</title>') || '';
  const metaDescription = extractMetaContent(html, 'description') || '';
  const metaKeywords = extractMetaContent(html, 'keywords') || '';
  
  // Extract headings
  const h1Tags = extractAllMatches(html, /<h1[^>]*>(.*?)<\/h1>/gi);
  const h2Tags = extractAllMatches(html, /<h2[^>]*>(.*?)<\/h2>/gi);
  const h3Tags = extractAllMatches(html, /<h3[^>]*>(.*?)<\/h3>/gi);
  
  // Extract paragraphs (simplified)
  const paragraphs = extractAllMatches(html, /<p[^>]*>(.*?)<\/p>/gi)
    .filter(text => text.length > 30)
    .slice(0, 15);
  
  // Extract button texts (simplified)
  const buttons = extractAllMatches(html, /<button[^>]*>(.*?)<\/button>/gi);
  const buttonLinks = extractAllMatches(html, /<a[^>]*class="[^"]*button[^"]*"[^>]*>(.*?)<\/a>/gi);
  const ctaButtons = [...buttons, ...buttonLinks]
    .filter(text => text.length > 0 && text.length < 100);

  // ENHANCED: Extract brand-related elements with improved white logo detection
  const logoUrls = extractLogoUrls(html, url);
  const cssColors = extractCssColors(html);
  const brandElements = extractBrandElements(html);
  
  // ENHANCED: Extract colors specifically associated with brand elements
  const brandAssociatedColors = extractBrandAssociatedColors(html, brandElements);
  
  // Combine all detected colors
  const allColors = [...new Set([...cssColors, ...brandAssociatedColors])];

  console.log('🎨 Enhanced brand extraction results:', { 
    logoUrls: logoUrls.length, 
    cssColors: cssColors.length,
    brandAssociatedColors: brandAssociatedColors.length,
    totalColors: allColors.length,
    brandElements: brandElements.length,
    foundLogos: logoUrls.slice(0, 3),
    foundColors: allColors.slice(0, 10),
    brandTexts: brandElements.slice(0, 5)
  });

  return {
    title: cleanHtml(title),
    metaDescription: cleanHtml(metaDescription),
    metaKeywords: cleanHtml(metaKeywords),
    
    headings: {
      h1: h1Tags.map(cleanHtml),
      h2: h2Tags.map(cleanHtml),
      h3: h3Tags.map(cleanHtml)
    },

    paragraphs: paragraphs.map(cleanHtml),
    ctaButtons: ctaButtons.map(cleanHtml),
    
    domain: new URL(url).hostname,
    wordCount: html.replace(/<[^>]*>/g, '').split(/\s+/).length,
    
    // Enhanced brand-related data with better white logo handling
    logoUrls,
    cssColors: allColors,
    brandElements
  };
}
