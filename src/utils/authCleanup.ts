
export const cleanupAuthState = () => {
  console.log('Cleaning up auth state...');
  
  // Remove standard auth tokens
  localStorage.removeItem('supabase.auth.token');
  
  // Remove all Supabase auth keys from localStorage
  Object.keys(localStorage).forEach((key) => {
    if (key.startsWith('supabase.auth.') || key.includes('sb-') || key.startsWith('supabase.') || key.includes('kwouztrxlpqynyzsxutq')) {
      console.log('Removing localStorage key:', key);
      localStorage.removeItem(key);
    }
  });
  
  // Remove from sessionStorage if in use
  Object.keys(sessionStorage || {}).forEach((key) => {
    if (key.startsWith('supabase.auth.') || key.includes('sb-') || key.startsWith('supabase.') || key.includes('kwouztrxlpqynyzsxutq')) {
      console.log('Removing sessionStorage key:', key);
      sessionStorage.removeItem(key);
    }
  });

  console.log('Auth state cleanup complete');
};

export const handleAuthError = async (error: any) => {
  console.error('Auth error:', error);
  
  // If it's a session error, clean up
  if (error?.message?.includes('session') || error?.message?.includes('token') || error?.message?.includes('Invalid login credentials')) {
    cleanupAuthState();
  }
};
