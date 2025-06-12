
// URL validation function
export function isValidUrl(string: string): boolean {
  try {
    const url = new URL(string);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch (_) {
    return false;
  }
}

// Helper functions for HTML parsing
export function extractBetween(html: string, start: string, end: string): string | null {
  const startIndex = html.toLowerCase().indexOf(start.toLowerCase());
  if (startIndex === -1) return null;
  
  const contentStart = startIndex + start.length;
  const endIndex = html.toLowerCase().indexOf(end.toLowerCase(), contentStart);
  if (endIndex === -1) return null;
  
  return html.substring(contentStart, endIndex).trim();
}

export function extractMetaContent(html: string, name: string): string | null {
  const regex = new RegExp(`<meta[^>]*name="${name}"[^>]*content="([^"]*)"`, 'i');
  const match = html.match(regex);
  return match ? match[1] : null;
}

export function extractAllMatches(html: string, regex: RegExp): string[] {
  const matches = [];
  let match;
  while ((match = regex.exec(html)) !== null) {
    matches.push(match[1]);
  }
  return matches;
}

export function cleanHtml(text: string): string {
  return text.replace(/<[^>]*>/g, '').replace(/&[^;]+;/g, '').trim();
}
