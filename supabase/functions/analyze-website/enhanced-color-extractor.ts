
import { extractAllMatches } from './utils.ts';

// Enhanced color extraction with better white logo handling
export function extractBrandColorsEnhanced(html: string): {
  primaryColors: string[];
  secondaryColors: string[];
  accentColors: string[];
  logoColors: string[];
} {
  const colors = new Set<string>();
  const logoColors = new Set<string>();
  
  // Extract colors from style tags with better parsing
  const styleBlocks = extractAllMatches(html, /<style[^>]*>([\s\S]*?)<\/style>/gi);
  styleBlocks.forEach(styleContent => {
    extractColorsFromCSS(styleContent, colors);
  });
  
  // Extract from inline styles
  extractColorsFromInlineStyles(html, colors);
  
  // ENHANCED: Extract colors from logo containers and brand elements
  extractColorsFromBrandElements(html, colors, logoColors);
  
  // ENHANCED: Extract colors from navigation and header elements (often contain brand colors)
  extractColorsFromNavigationElements(html, colors);
  
  // ENHANCED: Extract colors from button and CTA elements (often use brand colors)
  extractColorsFromInteractiveElements(html, colors);
  
  // Convert to arrays and categorize
  const allColors = Array.from(colors);
  const logoColorArray = Array.from(logoColors);
  
  // Filter and categorize colors
  const filteredColors = filterMeaningfulBrandColors(allColors);
  const categorizedColors = categorizeColors(filteredColors);
  
  console.log('🎨 Enhanced brand color extraction results:', {
    totalFound: allColors.length,
    meaningful: filteredColors.length,
    logoSpecific: logoColorArray.length,
    categorized: categorizedColors
  });
  
  return {
    primaryColors: categorizedColors.primary,
    secondaryColors: categorizedColors.secondary,
    accentColors: categorizedColors.accent,
    logoColors: logoColorArray
  };
}

function extractColorsFromCSS(css: string, colors: Set<string>) {
  // Hex colors (3, 4, 6, 8 digit)
  const hexColors = css.match(/#[0-9a-fA-F]{3,8}/g);
  if (hexColors) hexColors.forEach(color => colors.add(color.toLowerCase()));
  
  // RGB/RGBA colors
  const rgbColors = css.match(/rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+(?:\s*,\s*[\d.]+)?\s*\)/g);
  if (rgbColors) rgbColors.forEach(color => colors.add(color));
  
  // HSL/HSLA colors
  const hslColors = css.match(/hsla?\(\s*\d+\s*,\s*\d+%\s*,\s*\d+%(?:\s*,\s*[\d.]+)?\s*\)/g);
  if (hslColors) hslColors.forEach(color => colors.add(color));
  
  // CSS custom properties (often used for brand colors)
  const cssVariables = css.match(/--[^:;]*:\s*([^;]+)/g);
  if (cssVariables) {
    cssVariables.forEach(variable => {
      const colorMatch = variable.match(/#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)|hsla?\([^)]+\)/);
      if (colorMatch) colors.add(colorMatch[0]);
    });
  }
}

function extractColorsFromInlineStyles(html: string, colors: Set<string>) {
  const inlineStyleMatches = html.match(/style=["'][^"']*["']/gi);
  if (inlineStyleMatches) {
    inlineStyleMatches.forEach(styleAttr => {
      const hexColors = styleAttr.match(/#[0-9a-fA-F]{3,8}/g);
      if (hexColors) hexColors.forEach(color => colors.add(color.toLowerCase()));
      
      const rgbColors = styleAttr.match(/rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+(?:\s*,\s*[\d.]+)?\s*\)/g);
      if (rgbColors) rgbColors.forEach(color => colors.add(color));
    });
  }
}

function extractColorsFromBrandElements(html: string, colors: Set<string>, logoColors: Set<string>) {
  const brandElementSelectors = [
    // Logo containers - ENHANCED with more patterns
    /<div[^>]*(?:class|id)="[^"]*(?:logo|brand|mark|symbol)[^"]*"[^>]*>[\s\S]*?<\/div>/gi,
    /<img[^>]*(?:class|id|alt|src)="[^"]*logo[^"]*"[^>]*>/gi,
    /<svg[^>]*(?:class|id)="[^"]*(?:logo|brand)[^"]*"[^>]*>[\s\S]*?<\/svg>/gi,
    
    // Header and navigation sections
    /<header[^>]*>[\s\S]*?<\/header>/gi,
    /<nav[^>]*>[\s\S]*?<\/nav>/gi,
    
    // Brand containers with Hebrew support
    /<div[^>]*(?:class|id)="[^"]*(?:עליון|ראשי|לוגו|מותג)[^"]*"[^>]*>[\s\S]*?<\/div>/gi
  ];
  
  brandElementSelectors.forEach(pattern => {
    const elements = html.match(pattern);
    if (elements) {
      elements.forEach(element => {
        // Extract background colors from brand elements
        extractBackgroundColors(element, colors);
        
        // For logo-specific elements, also add to logo colors
        if (element.toLowerCase().includes('logo') || element.toLowerCase().includes('brand')) {
          extractBackgroundColors(element, logoColors);
        }
        
        // Extract fill colors from SVG elements (common in logos)
        const svgFillColors = element.match(/fill=["']([^"']+)["']/gi);
        if (svgFillColors) {
          svgFillColors.forEach(fill => {
            const colorMatch = fill.match(/["']([^"']+)["']/);
            if (colorMatch && isValidColor(colorMatch[1])) {
              colors.add(colorMatch[1]);
              logoColors.add(colorMatch[1]);
            }
          });
        }
      });
    }
  });
}

function extractColorsFromNavigationElements(html: string, colors: Set<string>) {
  const navPatterns = [
    /<nav[^>]*>[\s\S]*?<\/nav>/gi,
    /<div[^>]*class="[^"]*(?:nav|menu|header|top-bar)[^"]*"[^>]*>[\s\S]*?<\/div>/gi,
    /<ul[^>]*class="[^"]*(?:nav|menu)[^"]*"[^>]*>[\s\S]*?<\/ul>/gi
  ];
  
  navPatterns.forEach(pattern => {
    const elements = html.match(pattern);
    if (elements) {
      elements.forEach(element => {
        extractBackgroundColors(element, colors);
        
        // Extract link colors (often brand colors)
        const linkColors = element.match(/color:\s*([^;}"'\n]+)/gi);
        if (linkColors) {
          linkColors.forEach(colorDecl => {
            const color = colorDecl.replace(/color:\s*/i, '').trim();
            if (isValidColor(color)) {
              colors.add(color);
            }
          });
        }
      });
    }
  });
}

function extractColorsFromInteractiveElements(html: string, colors: Set<string>) {
  const interactivePatterns = [
    /<button[^>]*>[\s\S]*?<\/button>/gi,
    /<a[^>]*class="[^"]*(?:btn|button|cta)[^"]*"[^>]*>[\s\S]*?<\/a>/gi,
    /<input[^>]*type="submit"[^>]*>/gi
  ];
  
  interactivePatterns.forEach(pattern => {
    const elements = html.match(pattern);
    if (elements) {
      elements.forEach(element => {
        extractBackgroundColors(element, colors);
        
        // Extract border colors (often brand colors)
        const borderColors = element.match(/border(?:-color)?:\s*([^;}"'\n]+)/gi);
        if (borderColors) {
          borderColors.forEach(borderDecl => {
            const color = borderDecl.replace(/border(?:-color)?:\s*/i, '').trim();
            if (isValidColor(color)) {
              colors.add(color);
            }
          });
        }
      });
    }
  });
}

function extractBackgroundColors(element: string, colors: Set<string>) {
  const bgColorMatches = element.match(/background(?:-color)?:\s*([^;}"'\n]+)/gi);
  if (bgColorMatches) {
    bgColorMatches.forEach(match => {
      const colorValue = match.replace(/background(?:-color)?:\s*/i, '').trim();
      if (isValidColor(colorValue)) {
        colors.add(colorValue);
      }
    });
  }
}

function isValidColor(color: string): boolean {
  // Check if it's a hex color
  if (color.match(/#[0-9a-fA-F]{3,8}/)) return true;
  
  // Check if it's rgb/rgba
  if (color.match(/rgba?\([^)]+\)/)) return true;
  
  // Check if it's hsl/hsla
  if (color.match(/hsla?\([^)]+\)/)) return true;
  
  // Check if it's a named color (basic check)
  const namedColors = ['red', 'blue', 'green', 'yellow', 'orange', 'purple', 'black', 'white', 'gray', 'grey'];
  return namedColors.includes(color.toLowerCase());
}

function filterMeaningfulBrandColors(colors: string[]): string[] {
  return colors.filter(color => {
    const normalizedColor = color.toLowerCase();
    
    // Filter out very common non-brand colors
    const commonColors = [
      '#000', '#000000', '#fff', '#ffffff', 'white', 'black',
      'rgb(0,0,0)', 'rgb(255,255,255)', 'rgba(0,0,0,1)', 'rgba(255,255,255,1)',
      '#ccc', '#cccccc', '#ddd', '#dddddd', '#eee', '#eeeeee',
      '#f5f5f5', '#fafafa', '#999', '#999999', '#777', '#777777',
      '#333', '#333333', '#666', '#666666', 'transparent', 'inherit'
    ];
    
    return !commonColors.some(common => normalizedColor.includes(common));
  });
}

function categorizeColors(colors: string[]): {
  primary: string[];
  secondary: string[];
  accent: string[];
} {
  // Sort colors by frequency and prominence
  const sortedColors = colors.sort((a, b) => {
    // Prioritize hex colors over rgb
    const aIsHex = a.startsWith('#');
    const bIsHex = b.startsWith('#');
    
    if (aIsHex && !bIsHex) return -1;
    if (!aIsHex && bIsHex) return 1;
    
    return 0;
  });
  
  // Distribute colors into categories
  const primary = sortedColors.slice(0, 2);
  const secondary = sortedColors.slice(2, 4);
  const accent = sortedColors.slice(4, 6);
  
  return { primary, secondary, accent };
}

// ENHANCED: Detect colors from logo images using adjacent text or container colors
export function detectLogoAssociatedColors(html: string, logoUrls: string[]): string[] {
  const associatedColors = new Set<string>();
  
  logoUrls.forEach(logoUrl => {
    // Find the logo element in HTML
    const logoElementPattern = new RegExp(`<img[^>]*src=["']${logoUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>`, 'gi');
    const logoMatch = html.match(logoElementPattern);
    
    if (logoMatch) {
      logoMatch.forEach(logoElement => {
        // Extract colors from parent containers
        const parentContainerPattern = new RegExp(`<[^>]*>[^<]*${logoElement.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^<]*<\/[^>]*>`, 'gi');
        const parentMatch = html.match(parentContainerPattern);
        
        if (parentMatch) {
          parentMatch.forEach(parent => {
            extractBackgroundColors(parent, associatedColors);
          });
        }
      });
    }
  });
  
  return Array.from(associatedColors);
}
