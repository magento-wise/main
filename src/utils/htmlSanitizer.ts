/**
 * Minimal dependency-free HTML sanitizer.
 * - strips <script>, <style>, <iframe>, <object>, <embed>
 * - removes inline event handlers (on*)
 * - keeps a conservative set of attributes on common elements
 * NOTE: This is intentionally simple; good enough for preview UIs.
 */

const ALLOWED_ATTR = new Set([
  'href','src','alt','title','width','height','class','id','name','target','rel'
]);

const URL_ATTR = new Set(['href','src']);

function isSafeUrl(url: string) {
  try {
    const u = new URL(url, 'http://localhost'); // base to parse relative URLs
    const scheme = u.protocol.replace(':','').toLowerCase();
    return ['http','https','','about','data'].includes(scheme); // allow data for images if you need; tighten if desired
  } catch {
    return false;
  }
}

export function sanitize(html: string): string {
  if (!html || typeof html !== 'string') return '';

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  // remove dangerous elements
  doc.querySelectorAll('script, style, iframe, frame, object, embed, link').forEach(el => el.remove());

  // walk all elements and strip dangerous attributes
  doc.querySelectorAll<HTMLElement>('*').forEach(el => {
    // remove inline event handlers (on*)
    [...el.attributes].forEach(attr => {
      const name = attr.name.toLowerCase();

      // drop on* handlers
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
        return;
      }

      // keep only allowed attrs
      if (!ALLOWED_ATTR.has(name)) {
        el.removeAttribute(attr.name);
        return;
      }

      // validate url-like attributes
      if (URL_ATTR.has(name)) {
        const val = (attr.value || '').trim();
        if (!isSafeUrl(val)) {
          el.removeAttribute(attr.name);
        } else {
          // if href, add rel="noopener noreferrer" for _blank
          if (name === 'href' && el.getAttribute('target') === '_blank') {
            const rel = (el.getAttribute('rel') || '').split(/\s+/);
            if (!rel.includes('noopener')) rel.push('noopener');
            if (!rel.includes('noreferrer')) rel.push('noreferrer');
            el.setAttribute('rel', rel.filter(Boolean).join(' '));
          }
        }
      }
    });
  });

  return doc.body.innerHTML;
}

// Alias for backward compatibility
export const createSafeHTML = sanitize;

// Alias for script content sanitization
export const sanitizeScriptContent = sanitize;
