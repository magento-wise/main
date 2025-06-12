
import { ScrapedData } from './types.ts';
import { extractBetween, extractMetaContent, extractAllMatches, cleanHtml } from './utils.ts';

// Create basic analysis when website can't be scraped
export async function createBasicAnalysisFromUrl(url: string): Promise<ScrapedData> {
  const domain = new URL(url).hostname;
  const domainParts = domain.split('.');
  const companyName = domainParts[domainParts.length - 2] || domain;

  return {
    title: `${companyName.charAt(0).toUpperCase() + companyName.slice(1)} - Business Website`,
    metaDescription: `Professional business website for ${companyName}`,
    metaKeywords: `${companyName}, business, services, professional`,
    headings: {
      h1: [`Welcome to ${companyName}`, 'Our Services', 'About Us'],
      h2: ['Why Choose Us', 'Our Solutions', 'Contact Information'],
      h3: ['Experience', 'Quality', 'Results']
    },
    paragraphs: [
      `${companyName} is a professional business focused on delivering quality services to our clients.`,
      'We specialize in providing innovative solutions that meet the unique needs of each customer.',
      'Our team is dedicated to excellence and committed to helping businesses achieve their goals.'
    ],
    ctaButtons: ['Contact Us', 'Learn More', 'Get Started', 'Request Quote'],
    domain: domain,
    wordCount: 150,
    isBasicAnalysis: true
  };
}

// Website scraping function with better error handling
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
    wordCount: html.replace(/<[^>]*>/g, '').split(/\s+/).length
  };
}
