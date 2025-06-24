
import { extractAllMatches } from './utils.ts';

// Enhanced CSS color extraction with better patterns for brand detection
export function extractCssColors(html: string): string[] {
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
  
  // ENHANCED: Extract colors from navigation bars, headers, and brand elements
  const brandElementSelectors = [
    // Navigation and header sections
    /<nav[^>]*>[\s\S]*?<\/nav>/gi,
    /<header[^>]*>[\s\S]*?<\/header>/gi,
    /<div[^>]*class="[^"]*(?:nav|header|top|brand|main|primary)[^"]*"[^>]*>[\s\S]*?<\/div>/gi,
    // Top bars and menu bars
    /<div[^>]*class="[^"]*(?:topbar|menubar|toolbar)[^"]*"[^>]*>[\s\S]*?<\/div>/gi,
    // Brand containers
    /<div[^>]*id="[^"]*(?:brand|logo|main)[^"]*"[^>]*>[\s\S]*?<\/div>/gi
  ];
  
  brandElementSelectors.forEach(pattern => {
    const elements = html.match(pattern);
    if (elements) {
      elements.forEach(element => {
        // Extract background-color properties from these brand elements
        const bgColorMatches = element.match(/background-color:\s*([^;}"'\n]+)/gi);
        if (bgColorMatches) {
          bgColorMatches.forEach(match => {
            const colorValue = match.replace(/background-color:\s*/i, '').trim();
            if (colorValue.match(/#[0-9a-fA-F]{3,8}/)) {
              colors.add(colorValue.toLowerCase());
            } else if (colorValue.match(/rgba?\([^)]+\)/)) {
              colors.add(colorValue);
            }
          });
        }
        
        // Extract any colors from style attributes in these elements
        const styleAttrs = element.match(/style=["'][^"']*["']/gi);
        if (styleAttrs) {
          styleAttrs.forEach(styleAttr => {
            const hexColors = styleAttr.match(/#[0-9a-fA-F]{3,8}/g);
            if (hexColors) hexColors.forEach(color => colors.add(color.toLowerCase()));
            
            const rgbColors = styleAttr.match(/rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+(?:\s*,\s*[\d.]+)?\s*\)/g);
            if (rgbColors) rgbColors.forEach(color => colors.add(color));
          });
        }
      });
    }
  });
  
  // Extract colors from CSS custom properties (CSS variables) - often used for brand colors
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
  
  // Prioritize colors that are likely brand colors (blues, greens, etc.)
  const prioritizedColors = filteredColors.sort((a, b) => {
    const aNormalized = a.toLowerCase();
    const bNormalized = b.toLowerCase();
    
    // Prioritize hex colors over rgb
    const aIsHex = aNormalized.startsWith('#');
    const bIsHex = bNormalized.startsWith('#');
    
    if (aIsHex && !bIsHex) return -1;
    if (!aIsHex && bIsHex) return 1;
    
    return 0;
  });
  
  console.log('🎨 Enhanced color extraction found:', prioritizedColors.slice(0, 10));
  
  return prioritizedColors;
}
