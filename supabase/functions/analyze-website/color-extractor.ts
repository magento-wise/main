
import { extractAllMatches } from './utils.ts';

// Enhanced CSS color extraction with better patterns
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
