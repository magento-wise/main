
// Enhanced logo URL extraction with better selectors
export function extractLogoUrls(html: string, baseUrl: string): string[] {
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
