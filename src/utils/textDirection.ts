/**
 * Utility functions for handling text direction based on content language
 */

/**
 * Detects if text contains Hebrew or Arabic characters
 */
export const isRTLText = (text: string): boolean => {
  if (!text) return false;
  
  // Hebrew Unicode range: \u0590-\u05FF
  // Arabic Unicode range: \u0600-\u06FF, \u0750-\u077F, \u08A0-\u08FF
  const rtlRegex = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
  
  return rtlRegex.test(text);
};

/**
 * Returns appropriate CSS classes for text direction based on content
 */
export const getTextDirectionClass = (text: string): string => {
  return isRTLText(text) ? 'text-right rtl' : 'text-left ltr';
};

/**
 * Returns appropriate direction attribute value
 */
export const getTextDirection = (text: string): 'rtl' | 'ltr' => {
  return isRTLText(text) ? 'rtl' : 'ltr';
};