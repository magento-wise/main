
import { extractAllMatches } from './utils.ts';
import { detectLogoAssociatedColors } from './enhanced-color-extractor.ts';

// Enhanced brand element extraction with better white logo handling
export function extractBrandElements(html: string): string[] {
  const brandElements = [];
  
  // ENHANCED: More comprehensive brand element detection
  const brandSelectors = [
    // Logo-related elements
    'img[class*="logo" i]',
    'img[id*="logo" i]', 
    'img[alt*="logo" i]',
    'img[src*="logo" i]',
    
    // Brand container elements
    '.logo', '#logo', '.brand', '#brand',
    '.site-logo', '.site-brand', '.company-logo',
    '.navbar-brand', '.header-logo', '.main-logo',
    
    // Header and navigation brand elements
    'header .brand', 'nav .brand', 
    'header img:first-of-type', 'nav img:first-of-type',
    
    // Hebrew/RTL brand elements
    '.לוגו', '.מותג', '.עליון', '.ראשי',
    
    // SVG logos and brand marks
    'svg[class*="logo" i]', 'svg[id*="logo" i]',
    
    // Text-based brand elements
    '.brand-name', '.company-name', '.site-title',
    'h1[class*="brand" i]', 'h1[class*="logo" i]'
  ];
  
  // Extract elements using improved patterns
  brandSelectors.forEach(selector => {
    // Convert CSS selector to regex pattern for HTML parsing
    const patterns = convertSelectorToPatterns(selector);
    patterns.forEach(pattern => {
      const matches = html.match(pattern);
      if (matches) {
        matches.forEach(match => {
          const extractedText = extractTextContent(match);
          if (extractedText && extractedText.length > 0) {
            brandElements.push(extractedText);
          }
          
          // Extract alt text for images
          const altMatch = match.match(/alt=["']([^"']+)["']/i);
          if (altMatch && altMatch[1]) {
            brandElements.push(altMatch[1]);
          }
          
          // Extract title attributes
          const titleMatch = match.match(/title=["']([^"']+)["']/i);
          if (titleMatch && titleMatch[1]) {
            brandElements.push(titleMatch[1]);
          }
        });
      }
    });
  });
  
  // ENHANCED: Extract brand elements from specific page sections
  extractBrandFromPageSections(html, brandElements);
  
  // ENHANCED: Extract brand information from meta tags
  extractBrandFromMetaTags(html, brandElements);
  
  // Remove duplicates and filter meaningful elements
  const uniqueElements = [...new Set(brandElements)];
  const filteredElements = uniqueElements.filter(element => 
    element.length > 1 && 
    element.length < 100 &&
    !isCommonNonBrandText(element)
  );
  
  console.log('🏷️ Enhanced brand element extraction found:', {
    total: filteredElements.length,
    elements: filteredElements.slice(0, 5)
  });
  
  return filteredElements;
}

function convertSelectorToPatterns(selector: string): RegExp[] {
  const patterns = [];
  
  if (selector.includes('img')) {
    // Handle image selectors
    if (selector.includes('[class*="logo"')) {
      patterns.push(/<img[^>]*class="[^"]*logo[^"]*"[^>]*>/gi);
    }
    if (selector.includes('[id*="logo"')) {
      patterns.push(/<img[^>]*id="[^"]*logo[^"]*"[^>]*>/gi);
    }
    if (selector.includes('[alt*="logo"')) {
      patterns.push(/<img[^>]*alt="[^"]*logo[^"]*"[^>]*>/gi);
    }
    if (selector.includes('[src*="logo"')) {
      patterns.push(/<img[^>]*src="[^"]*logo[^"]*"[^>]*>/gi);
    }
  } else if (selector.includes('svg')) {
    // Handle SVG selectors
    if (selector.includes('[class*="logo"')) {
      patterns.push(/<svg[^>]*class="[^"]*logo[^"]*"[^>]*>[\s\S]*?<\/svg>/gi);
    }
    if (selector.includes('[id*="logo"')) {
      patterns.push(/<svg[^>]*id="[^"]*logo[^"]*"[^>]*>[\s\S]*?<\/svg>/gi);
    }
  } else if (selector.startsWith('.') || selector.startsWith('#')) {
    // Handle class and ID selectors
    const attribute = selector.startsWith('.') ? 'class' : 'id';
    const value = selector.substring(1);
    patterns.push(new RegExp(`<[^>]*${attribute}="[^"]*${value}[^"]*"[^>]*>([\\s\\S]*?)<\/[^>]*>`, 'gi'));
  }
  
  return patterns;
}

function extractTextContent(htmlElement: string): string {
  // Remove HTML tags and extract text content
  const textContent = htmlElement
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  
  return textContent;
}

function extractBrandFromPageSections(html: string, brandElements: string[]) {
  // Extract from header section
  const headerMatches = html.match(/<header[^>]*>[\s\S]*?<\/header>/gi);
  if (headerMatches) {
    headerMatches.forEach(header => {
      // Look for prominent text in headers (likely brand names)
      const h1Matches = header.match(/<h1[^>]*>([^<]+)<\/h1>/gi);
      if (h1Matches) {
        h1Matches.forEach(h1 => {
          const text = extractTextContent(h1);
          if (text) brandElements.push(text);
        });
      }
      
      // Look for brand-related links
      const brandLinks = header.match(/<a[^>]*class="[^"]*brand[^"]*"[^>]*>([^<]+)<\/a>/gi);
      if (brandLinks) {
        brandLinks.forEach(link => {
          const text = extractTextContent(link);
          if (text) brandElements.push(text);
        });
      }
    });
  }
  
  // Extract from navigation
  const navMatches = html.match(/<nav[^>]*>[\s\S]*?<\/nav>/gi);
  if (navMatches) {
    navMatches.forEach(nav => {
      // Look for first prominent link (often brand name)
      const firstLink = nav.match(/<a[^>]*>([^<]+)<\/a>/i);
      if (firstLink) {
        const text = extractTextContent(firstLink[0]);
        if (text && text.length > 2) brandElements.push(text);
      }
    });
  }
}

function extractBrandFromMetaTags(html: string, brandElements: string[]) {
  // Extract from meta tags
  const metaPatterns = [
    /<meta[^>]*name="application-name"[^>]*content="([^"]+)"[^>]*>/gi,
    /<meta[^>]*property="og:site_name"[^>]*content="([^"]+)"[^>]*>/gi,
    /<meta[^>]*name="author"[^>]*content="([^"]+)"[^>]*>/gi,
    /<meta[^>]*name="publisher"[^>]*content="([^"]+)"[^>]*>/gi
  ];
  
  metaPatterns.forEach(pattern => {
    const matches = html.match(pattern);
    if (matches) {
      matches.forEach(match => {
        const contentMatch = match.match(/content="([^"]+)"/i);
        if (contentMatch && contentMatch[1]) {
          brandElements.push(contentMatch[1]);
        }
      });
    }
  });
  
  // Extract from title tag
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  if (titleMatch && titleMatch[1]) {
    // Often the first part of title is brand name
    const titleParts = titleMatch[1].split(/[-|–—]/);
    if (titleParts.length > 1) {
      const brandPart = titleParts[0].trim();
      if (brandPart.length > 2) {
        brandElements.push(brandPart);
      }
    }
  }
}

function isCommonNonBrandText(text: string): boolean {
  const commonTexts = [
    'home', 'about', 'contact', 'menu', 'search', 'login', 'register',
    'welcome', 'hello', 'click here', 'read more', 'learn more',
    'get started', 'sign up', 'log in', 'privacy', 'terms',
    'ביתא', 'אודות', 'צור קשר', 'תפריט', 'חיפוש', 'התחברות'
  ];
  
  return commonTexts.some(common => 
    text.toLowerCase().includes(common) || text.length < 2
  );
}

// ENHANCED: Extract brand colors specifically associated with detected brand elements
export function extractBrandAssociatedColors(html: string, brandElements: string[]): string[] {
  const brandColors = new Set<string>();
  
  brandElements.forEach(brandElement => {
    // Find HTML elements containing this brand text
    const elementPattern = new RegExp(`<[^>]*>[^<]*${brandElement.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^<]*<\/[^>]*>`, 'gi');
    const elementMatches = html.match(elementPattern);
    
    if (elementMatches) {
      elementMatches.forEach(element => {
        // Extract colors from these brand-associated elements
        const colorMatches = element.match(/(?:color|background-color|border-color):\s*([^;}"'\n]+)/gi);
        if (colorMatches) {
          colorMatches.forEach(colorDecl => {
            const color = colorDecl.replace(/.*:\s*/, '').trim();
            if (isValidBrandColor(color)) {
              brandColors.add(color);
            }
          });
        }
      });
    }
  });
  
  return Array.from(brandColors);
}

function isValidBrandColor(color: string): boolean {
  // Check if it's a meaningful brand color (not common web colors)
  const commonWebColors = ['inherit', 'transparent', 'currentColor', 'initial', 'unset'];
  return !commonWebColors.includes(color.toLowerCase()) && color.length > 2;
}
