// Test duration filtering logic
function parseDuration(duration) {
  const matches = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!matches) return 0;
  
  const hours = parseInt(matches[1] || '0', 10);
  const minutes = parseInt(matches[2] || '0', 10);
  const seconds = parseInt(matches[3] || '0', 10);
  
  return hours * 3600 + minutes * 60 + seconds;
}

function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

// Test cases
const testVideos = [
  { title: "Short video", duration: "PT2M30S" }, // 2:30 - should be rejected
  { title: "YouTube Short", duration: "PT45S" }, // 0:45 - should be rejected as short
  { title: "Good video", duration: "PT10M15S" }, // 10:15 - should be accepted
  { title: "Long video", duration: "PT2H30M" }, // 2:30:00 - should be accepted
  { title: "Very long video", duration: "PT3H45M" }, // 3:45:00 - might be rejected if max duration is set
];

const durationSettings = {
  minDuration: 480, // 8 minutes
  maxDuration: 7200, // 2 hours
  excludeShorts: true,
  shortsMaxDuration: 60
};

console.log("Testing duration filtering logic:");
console.log("Settings:", durationSettings);
console.log("");

testVideos.forEach(video => {
  const durationInSeconds = parseDuration(video.duration);
  const durationDisplay = formatDuration(durationInSeconds);
  
  console.log(`Video: "${video.title}" (${durationDisplay})`);
  
  let result = "UNKNOWN";
  let reason = "";
  
  if (durationSettings.excludeShorts && durationInSeconds < durationSettings.shortsMaxDuration) {
    result = "REJECTED";
    reason = "YouTube Shorts are excluded from processing";
  } else if (durationInSeconds >= durationSettings.minDuration) {
    if (durationSettings.maxDuration > 0 && durationInSeconds > durationSettings.maxDuration) {
      result = "REJECTED";
      reason = `Video exceeds maximum duration limit of ${Math.floor(durationSettings.maxDuration / 60)} minutes`;
    } else {
      result = "APPROVED";
      reason = "Meets duration requirements";
    }
  } else if (!durationSettings.excludeShorts && durationInSeconds < durationSettings.shortsMaxDuration) {
    result = "REJECTED";
    reason = "YouTube Shorts cannot be converted to articles";
  } else {
    result = "REJECTED";
    reason = `Video too short - minimum duration is ${Math.floor(durationSettings.minDuration / 60)} minutes`;
  }
  
  console.log(`  Result: ${result}`);
  console.log(`  Reason: ${reason}`);
  console.log("");
});

// Test the specific problematic video
console.log("Testing the problematic video 9hKLMoSYz6k:");
console.log("Note: We need to get the actual duration from YouTube API");
console.log("But based on the issue, it's likely a short video that shouldn't be processed"); 