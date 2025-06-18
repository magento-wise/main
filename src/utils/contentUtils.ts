
// Utility functions for cleaning and formatting article content

export const stripHtmlCodeBlocks = (content: string): string => {
  if (!content) return '';
  
  // Remove HTML code blocks like ```html ... ```
  let cleaned = content.replace(/```html\s*[\s\S]*?```/gi, '');
  
  // Remove any other code blocks that might be present
  cleaned = cleaned.replace(/```[\s\S]*?```/gi, '');
  
  // Remove excessive whitespace and line breaks
  cleaned = cleaned.replace(/\n\s*\n\s*\n/g, '\n\n');
  
  // Trim whitespace
  cleaned = cleaned.trim();
  
  return cleaned;
};

export const extractExcerpt = (content: string, maxLength: number = 150): string => {
  if (!content) return '';
  
  // First clean the content
  const cleaned = stripHtmlCodeBlocks(content);
  
  // Remove any remaining HTML tags
  const textOnly = cleaned.replace(/<[^>]*>/g, '');
  
  // Extract first paragraph or sentences
  const sentences = textOnly.split(/[.!?]+/);
  let excerpt = '';
  
  for (const sentence of sentences) {
    const trimmed = sentence.trim();
    if (trimmed && excerpt.length + trimmed.length + 1 <= maxLength) {
      excerpt += (excerpt ? '. ' : '') + trimmed;
    } else {
      break;
    }
  }
  
  // If we still don't have enough, just truncate
  if (excerpt.length < 50 && textOnly.length > 0) {
    excerpt = textOnly.substring(0, maxLength).trim();
    if (excerpt.length === maxLength) {
      excerpt += '...';
    }
  } else if (excerpt && !excerpt.endsWith('.')) {
    excerpt += '...';
  }
  
  return excerpt;
};

export const cleanArticleTitle = (title: string): string => {
  if (!title) return '';
  
  // Remove any HTML code block markers from title
  let cleaned = title.replace(/```html\s*/gi, '');
  cleaned = cleaned.replace(/```/g, '');
  
  // Remove excessive whitespace
  cleaned = cleaned.replace(/\s+/g, ' ').trim();
  
  return cleaned;
};

export const formatArticleContent = (content: string): string => {
  if (!content) return '';
  
  // Clean HTML code blocks
  let formatted = stripHtmlCodeBlocks(content);
  
  // Ensure proper paragraph spacing
  formatted = formatted.replace(/\n{3,}/g, '\n\n');
  
  return formatted;
};
