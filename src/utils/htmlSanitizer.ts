import DOMPurify from 'dompurify';

// Configure DOMPurify with safe defaults
const createSanitizer = () => {
  return DOMPurify.sanitize;
};

// Sanitize HTML content for article display
export const sanitizeArticleContent = (htmlContent: string): string => {
  const sanitize = createSanitizer();
  return sanitize(htmlContent, {
    ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'u', 'ol', 'ul', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote'],
    ALLOWED_ATTR: ['class'],
    FORBID_TAGS: ['script', 'object', 'embed', 'form', 'input'],
    FORBID_ATTR: ['onclick', 'onload', 'onerror', 'onmouseover']
  });
};

// Sanitize HTML for preview purposes (more restrictive)
export const sanitizePreviewContent = (htmlContent: string): string => {
  const sanitize = createSanitizer();
  return sanitize(htmlContent, {
    ALLOWED_TAGS: ['p', 'br', 'strong', 'em'],
    ALLOWED_ATTR: []
  });
};

// For script content - extremely restrictive (should not allow HTML at all)
export const sanitizeScriptContent = (content: string): string => {
  // For script content, we should validate it's safe JavaScript, not HTML
  // Remove any HTML tags completely
  return content.replace(/<[^>]*>/g, '');
};

// Safe component for rendering sanitized HTML
export const createSafeHTML = (htmlContent: string, sanitizer: (content: string) => string = sanitizeArticleContent) => {
  return { __html: sanitizer(htmlContent) };
};