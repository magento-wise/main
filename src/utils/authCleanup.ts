
export const cleanupAuthState = () => {
  // Remove standard auth tokens
  localStorage.removeItem('supabase.auth.token');
  
  // Remove all Supabase auth keys from localStorage
  Object.keys(localStorage).forEach((key) => {
    if (key.startsWith('supabase.auth.') || key.includes('sb-') || key.startsWith('supabase.') || key.includes('kwouztrxlpqynyzsxutq')) {
      localStorage.removeItem(key);
    }
  });
  
  // Remove from sessionStorage if in use
  Object.keys(sessionStorage || {}).forEach((key) => {
    if (key.startsWith('supabase.auth.') || key.includes('sb-') || key.startsWith('supabase.') || key.includes('kwouztrxlpqynyzsxutq')) {
      sessionStorage.removeItem(key);
    }
  });

  // Clear any cached auth data
  try {
    indexedDB.deleteDatabase('supabase-auth-token');
  } catch (error) {
    // Ignore errors
  }
};

export const handleAuthError = async (error: any) => {
  console.error('Auth error:', error);
  
  // If it's a session error, clean up and redirect
  if (error?.message?.includes('session') || error?.message?.includes('token') || error?.message?.includes('Invalid login credentials')) {
    cleanupAuthState();
    // Don't redirect immediately, let the component handle it
  }
};
