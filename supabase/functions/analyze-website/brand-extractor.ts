
// Enhanced brand elements extraction with focus on navigation and header colors
export function extractBrandElements(html: string): string[] {
  const elements = new Set<string>();
  
  // Extract brand-related class names with better patterns
  const brandClassPatterns = [
    /class=["'][^"']*(?:brand|logo|primary|secondary|accent|main|theme|corporate)[^"']*["']/gi,
    /class=["'][^"']*(?:header|nav|top|site|menu|toolbar|topbar)[^"']*["']/gi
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
  
  // ENHANCED: Extract navigation bar and header background colors as brand indicators
  const navigationSections = [
    /<nav[^>]*(?:style="[^"]*background[^"]*"|class="[^"]*nav[^"]*")[^>]*>/gi,
    /<header[^>]*(?:style="[^"]*background[^"]*"|class="[^"]*header[^"]*")[^>]*>/gi,
    /<div[^>]*class="[^"]*(?:topbar|menubar|main-nav|primary-nav)[^"]*"[^>]*>/gi
  ];
  
  navigationSections.forEach(pattern => {
    const navElements = html.match(pattern);
    if (navElements) {
      navElements.forEach(element => {
        // Extract background colors from navigation elements
        const bgColorMatch = element.match(/background-color:\s*([^;}"'\n]+)/i);
        if (bgColorMatch) {
          elements.add(`Nav Background: ${bgColorMatch[1].trim()}`);
        }
        
        // Extract class names that might indicate brand styling
        const classMatch = element.match(/class=["']([^"']+)["']/);
        if (classMatch) {
          elements.add(`Brand Navigation: ${classMatch[1]}`);
        }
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
