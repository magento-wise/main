
export const normalizeUrl = (url: string): string => {
  let normalized = url.trim();
  if (!normalized.startsWith('http://') && !normalized.startsWith('https://')) {
    normalized = 'https://' + normalized;
  }
  return normalized.replace(/\/$/, '');
};

export const getPossibleCauses = (status: number): string[] => {
  switch (status) {
    case 401:
      return [
        'JSON Basic Authentication plugin not installed',
        'Plugin not activated',
        'Incorrect username or password',
        'User account disabled'
      ];
    case 403:
      return [
        'User lacks necessary permissions',
        'Security plugin blocking access',
        'IP address not whitelisted'
      ];
    case 404:
      return [
        'REST API disabled in WordPress',
        'Permalink structure issues',
        'Plugin conflicts'
      ];
    case 500:
      return [
        'WordPress fatal error',
        'Plugin conflicts',
        'Server configuration issues',
        'Database connection problems'
      ];
    default:
      return ['Unknown server error'];
  }
};
