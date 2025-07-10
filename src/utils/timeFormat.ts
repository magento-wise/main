export function formatVideoDuration(duration: string | null): string {
  if (!duration) return '00:00';
  
  // Handle ISO 8601 duration format (e.g., "PT15M47S")
  if (duration.startsWith('PT')) {
    const matches = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!matches) return '00:00';
    
    const hours = parseInt(matches[1] || '0');
    const minutes = parseInt(matches[2] || '0');
    const seconds = parseInt(matches[3] || '0');
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    } else {
      return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }
  }
  
  // If it's already in a readable format, return as is
  return duration;
}