
// Enhanced brand elements extraction
export function extractBrandElements(html: string): string[] {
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
