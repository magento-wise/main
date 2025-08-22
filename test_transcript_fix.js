// Test YouTube Transcript Extraction with Real Video
// Run this to test if the transcript fix is working

const testVideoId = 'dQw4w9WgXcQ'; // Rick Astley - Never Gonna Give You Up (public video)

console.log('🧪 Testing YouTube Transcript Extraction...');
console.log(`📹 Testing with video ID: ${testVideoId}`);

// Test the third-party transcript API endpoints directly
async function testTranscriptAPIs() {
  const apiEndpoints = [
    `https://youtube-transcript-api.vercel.app/api/transcript?videoId=${testVideoId}`,
    `https://youtube-transcript.p.rapidapi.com/youtube-transcript?videoId=${testVideoId}`,
    `https://youtube-scraper-api.vercel.app/api/transcript/${testVideoId}`
  ];
  
  for (let i = 0; i < apiEndpoints.length; i++) {
    const endpoint = apiEndpoints[i];
    console.log(`\n🔍 Testing API ${i + 1}: ${endpoint.split('.')[1]}`);
    
    try {
      const response = await fetch(endpoint, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; TranscriptExtractor/1.0)',
          'Accept': 'application/json'
        }
      });
      
      console.log(`   Status: ${response.status} ${response.statusText}`);
      
      if (response.ok) {
        const data = await response.json();
        console.log(`   Response Type: ${typeof data}`);
        console.log(`   Data Keys: ${Object.keys(data).join(', ')}`);
        
        // Try to extract transcript
        let transcript = null;
        
        if (data.transcript && Array.isArray(data.transcript)) {
          transcript = data.transcript.map(item => item.text).join(' ');
        } else if (data.text) {
          transcript = data.text;
        } else if (Array.isArray(data)) {
          transcript = data.map(item => item.text || item.content).join(' ');
        } else if (typeof data === 'string') {
          transcript = data;
        }
        
        if (transcript && transcript.trim().length > 100) {
          console.log(`   ✅ SUCCESS: Got transcript (${transcript.length} chars)`);
          console.log(`   Preview: ${transcript.substring(0, 150)}...`);
          return true;
        } else {
          console.log(`   ⚠️ No usable transcript found`);
        }
      } else {
        console.log(`   ❌ API failed: ${response.status}`);
      }
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`);
    }
  }
  
  return false;
}

// Run the test
testTranscriptAPIs().then(success => {
  console.log(`\n🎯 Test Result: ${success ? 'SUCCESS' : 'FAILED'}`);
  
  if (success) {
    console.log('✅ Your transcript fix should be working!');
    console.log('✅ The application should now extract real YouTube content');
  } else {
    console.log('❌ Transcript APIs are not accessible');
    console.log('❌ The application will fall back to metadata extraction');
  }
  
  console.log('\n📋 Next Steps:');
  console.log('1. Check your application logs for the new success messages');
  console.log('2. Generate an article and check if content is more specific');
  console.log('3. Look for "SUCCESS: Retrieved transcript from API" in logs');
});