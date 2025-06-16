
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

// Enhanced logo URL extraction with better selectors
function extractLogoUrls(html: string, baseUrl: string): string[] {
  const logoUrls = [];
  
  // More comprehensive logo selectors including Hebrew websites
  const logoSelectors = [
    // Direct logo class/id patterns
    'img[class*="logo" i]',
    'img[id*="logo" i]',
    'img[alt*="logo" i]',
    'img[src*="logo" i]',
    
    // Container-based patterns
    '.logo img', '#logo img',
    '.site-logo img', '.site-brand img',
    '.navbar-brand img', '.header-logo img',
    '.brand img', '.company-logo img',
    
    // Header/navigation area images (likely logos)
    'header img:first-of-type',
    '.header img:first-of-type',
    'nav img:first-of-type',
    '.navbar img:first-of-type',
    '.top-bar img:first-of-type',
    
    // Hebrew/RTL specific patterns
    '.עליון img', '.ראשי img',
    
    // Generic but targeted selectors
    'img[width][height]' // Often logos have specific dimensions
  ];
  
  for (const selector of logoSelectors) {
    // Use a more flexible regex to find images
    const imgPattern = new RegExp(`<img[^>]*(?:class|id|alt|src)=[^>]*${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/img\[.*?\]/, '[^>]*')}[^>]*src=["']([^"']+)["'][^>]*>`, 'gi');
    const matches = html.match(imgPattern);
    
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
  
  // Also extract images from header/nav sections more broadly
  const headerSections = [
    /<header[^>]*>[\s\S]*?<\/header>/gi,
    /<nav[^>]*>[\s\S]*?<\/nav>/gi,
    /<div[^>]*class="[^"]*(?:header|nav|top|brand)[^"]*"[^>]*>[\s\S]*?<\/div>/gi
  ];
  
  headerSections.forEach(pattern => {
    const sections = html.match(pattern);
    if (sections) {
      sections.forEach(section => {
        const imgMatches = section.match(/<img[^>]*src=["']([^"']+)["'][^>]*>/gi);
        if (imgMatches) {
          imgMatches.forEach(img => {
            const srcMatch = img.match(/src=["']([^"']+)["']/);
            if (srcMatch) {
              const src = srcMatch[1];
              const fullUrl = src.startsWith('http') ? src : new URL(src, baseUrl).href;
              logoUrls.push(fullUrl);
            }
          });
        }
      });
    }
  });
  
  return [...new Set(logoUrls)]; // Remove duplicates
}

// Enhanced CSS color extraction with better patterns
function extractCssColors(html: string): string[] {
  const colors = new Set<string>();
  
  // Extract from style tags
  const styleBlocks = extractAllMatches(html, /<style[^>]*>([\s\S]*?)<\/style>/gi);
  styleBlocks.forEach(styleContent => {
    // Find hex colors (3, 4, 6, 8 digit)
    const hexColors = styleContent.match(/#[0-9a-fA-F]{3,8}/g);
    if (hexColors) hexColors.forEach(color => colors.add(color.toLowerCase()));
    
    // Find rgb/rgba colors
    const rgbColors = styleContent.match(/rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+(?:\s*,\s*[\d.]+)?\s*\)/g);
    if (rgbColors) rgbColors.forEach(color => colors.add(color));
    
    // Find hsl/hsla colors
    const hslColors = styleContent.match(/hsla?\(\s*\d+\s*,\s*\d+%\s*,\s*\d+%(?:\s*,\s*[\d.]+)?\s*\)/g);
    if (hslColors) hslColors.forEach(color => colors.add(color));
  });
  
  // Extract from inline styles
  const inlineStyleMatches = html.match(/style=["'][^"']*["']/gi);
  if (inlineStyleMatches) {
    inlineStyleMatches.forEach(styleAttr => {
      // Extract colors from the style attribute
      const hexColors = styleAttr.match(/#[0-9a-fA-F]{3,8}/g);
      if (hexColors) hexColors.forEach(color => colors.add(color.toLowerCase()));
      
      const rgbColors = styleAttr.match(/rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+(?:\s*,\s*[\d.]+)?\s*\)/g);
      if (rgbColors) rgbColors.forEach(color => colors.add(color));
    });
  }
  
  // Extract colors from CSS custom properties (CSS variables)
  const cssVariables = html.match(/--[^:;]*:\s*([^;]+)/g);
  if (cssVariables) {
    cssVariables.forEach(variable => {
      const colorMatch = variable.match(/#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)|hsla?\([^)]+\)/);
      if (colorMatch) colors.add(colorMatch[0]);
    });
  }
  
  // Extract from external stylesheets referenced in the HTML
  const linkTags = html.match(/<link[^>]*rel=["']stylesheet["'][^>]*>/gi);
  if (linkTags) {
    // Note: We can't fetch external stylesheets in this context, but we log them
    console.log('📄 Found external stylesheets:', linkTags.length);
  }
  
  // Convert Set to Array and filter out common non-brand colors
  const filteredColors = Array.from(colors).filter(color => {
    const normalizedColor = color.toLowerCase();
    // Filter out very common non-brand colors
    const commonColors = [
      '#000', '#000000', '#fff', '#ffffff', '#white', '#black',
      'rgb(0,0,0)', 'rgb(255,255,255)', 'rgba(0,0,0,1)', 'rgba(255,255,255,1)',
      '#ccc', '#cccccc', '#ddd', '#dddddd', '#eee', '#eeeeee',
      '#f5f5f5', '#fafafa', '#999', '#999999', '#777', '#777777'
    ];
    return !commonColors.some(common => normalizedColor.includes(common));
  });
  
  return filteredColors;
}

// Enhanced brand elements extraction
function extractBrandElements(html: string): string[] {
  const elements = new Set<string>();
  
  // Extract brand-related class names with better patterns
  const brandClassPatterns = [
    /class=["'][^"']*(?:brand|logo|primary|secondary|accent|main|theme|corporate)[^"']*["']/gi,
    /class=["'][^"']*(?:header|nav|top|site)[^"']*["']/gi
  ];
  
  brandClassPatterns.forEach(pattern => {
    const matches = html.match(pattern);
    if (matches) {
      matches.forEach(match => {
        const classMatch = match.match(/class=["']([^"']+)["']/);
        if (classMatch) elements.add(classMatch[1]);
      });
    }
  });
  
  // Extract font families with better parsing
  const fontMatches = html.match(/font-family:\s*([^;}"'\n]+)/gi);
  if (fontMatches) {
    fontMatches.forEach(match => {
      const fontFamily = match.replace(/font-family:\s*/i, '').trim();
      if (fontFamily && !fontFamily.includes('Arial') && !fontFamily.includes('sans-serif')) {
        elements.add(`Font: ${fontFamily}`);
      }
    });
  }
  
  // Extract color scheme indicators
  const colorSchemeMatches = html.match(/(?:data-theme|theme|color-scheme)=["']([^"']+)["']/gi);
  if (colorSchemeMatches) {
    colorSchemeMatches.forEach(match => {
      const themeMatch = match.match(/=["']([^"']+)["']/);
      if (themeMatch) elements.add(`Theme: ${themeMatch[1]}`);
    });
  }
  
  return Array.from(elements);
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

  // Extract brand-related elements with enhanced detection
  const logoUrls = extractLogoUrls(html, url);
  const cssColors = extractCssColors(html);
  const brandElements = extractBrandElements(html);

  console.log('🎨 Enhanced brand extraction results:', { 
    logoUrls: logoUrls.length, 
    cssColors: cssColors.length, 
    brandElements: brandElements.length,
    foundLogos: logoUrls.slice(0, 3),
    foundColors: cssColors.slice(0, 10)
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
    
    // Enhanced brand-related data
    logoUrls,
    cssColors,
    brandElements
  };
}
