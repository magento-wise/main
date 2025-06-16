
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
    isBasicAnalysis: true,
    logoUrls: [],
    cssColors: [],
    brandElements: []
  };
}

// Extract logo URLs from website
function extractLogoUrls(html: string, baseUrl: string): string[] {
  const logoUrls = [];
  
  // Common selectors for logos
  const logoSelectors = [
    'img[alt*="logo" i]',
    'img[src*="logo" i]',
    'img[class*="logo" i]',
    'img[id*="logo" i]',
    '.logo img',
    '#logo img',
    'header img:first-child',
    '.header img:first-child',
    '.navbar-brand img',
    '.site-logo img'
  ];
  
  // Extract logo URLs using regex patterns
  for (const selector of logoSelectors) {
    const matches = html.match(new RegExp(`<img[^>]*(?:class|id|alt|src).*?${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}.*?src=["']([^"']+)["'][^>]*>`, 'gi'));
    if (matches) {
      matches.forEach(match => {
        const srcMatch = match.match(/src=["']([^"']+)["']/);
        if (srcMatch) {
          const src = srcMatch[1];
          const fullUrl = src.startsWith('http') ? src : new URL(src, baseUrl).href;
          logoUrls.push(fullUrl);
        }
      });
    }
  }
  
  // Also look for any image in header/nav areas
  const headerImages = extractAllMatches(html, /<header[^>]*>[\s\S]*?<img[^>]*src=["']([^"']+)["'][^>]*>[\s\S]*?<\/header>/gi);
  const navImages = extractAllMatches(html, /<nav[^>]*>[\s\S]*?<img[^>]*src=["']([^"']+)["'][^>]*>[\s\S]*?<\/nav>/gi);
  
  logoUrls.push(...headerImages.map(src => src.startsWith('http') ? src : new URL(src, baseUrl).href));
  logoUrls.push(...navImages.map(src => src.startsWith('http') ? src : new URL(src, baseUrl).href));
  
  return [...new Set(logoUrls)]; // Remove duplicates
}

// Extract CSS colors from styles
function extractCssColors(html: string): string[] {
  const colors = [];
  
  // Extract from style tags
  const styleBlocks = extractAllMatches(html, /<style[^>]*>([\s\S]*?)<\/style>/gi);
  styleBlocks.forEach(styleContent => {
    // Find hex colors
    const hexColors = styleContent.match(/#[0-9a-fA-F]{3,6}/g);
    if (hexColors) colors.push(...hexColors);
    
    // Find rgb colors
    const rgbColors = styleContent.match(/rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)/g);
    if (rgbColors) colors.push(...rgbColors);
  });
  
  // Extract from inline styles
  const inlineStyles = extractAllMatches(html, /style=["'][^"']*color:\s*([^;"']+)[^"']*["']/gi);
  colors.push(...inlineStyles);
  
  return [...new Set(colors)]; // Remove duplicates
}

// Extract brand elements like fonts, classes
function extractBrandElements(html: string): string[] {
  const elements = [];
  
  // Extract brand-related class names
  const brandClasses = html.match(/class=["'][^"']*(?:brand|logo|primary|secondary|accent|main)[^"']*["']/gi);
  if (brandClasses) {
    brandClasses.forEach(match => {
      const classMatch = match.match(/class=["']([^"']+)["']/);
      if (classMatch) elements.push(classMatch[1]);
    });
  }
  
  // Extract font families
  const fontMatches = html.match(/font-family:\s*([^;}"']+)/gi);
  if (fontMatches) {
    elements.push(...fontMatches.map(match => match.replace('font-family:', '').trim()));
  }
  
  return [...new Set(elements)]; // Remove duplicates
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

  // Extract brand-related elements
  const logoUrls = extractLogoUrls(html, url);
  const cssColors = extractCssColors(html);
  const brandElements = extractBrandElements(html);

  console.log('🎨 Extracted brand elements:', { logoUrls: logoUrls.length, cssColors: cssColors.length, brandElements: brandElements.length });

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
    
    // Brand-related data
    logoUrls,
    cssColors,
    brandElements
  };
}
