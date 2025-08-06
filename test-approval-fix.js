// Test script to verify the approval fix works
// Run this in browser console on your app

async function testApprovalFix() {
  console.log('🧪 Testing approval functionality...');
  
  try {
    // Get a pending preview (you'll need to replace with actual preview ID)
    const testPreviewId = 'YOUR_PREVIEW_ID_HERE'; // Replace with real ID
    const testUserId = 'YOUR_USER_ID_HERE'; // Replace with real user ID
    
    // Import the ApprovalService (adjust path if needed)
    const { ApprovalService } = await import('./src/services/ApprovalService.ts');
    
    // Test the approval
    const result = await ApprovalService.approvePreview({
      previewId: testPreviewId,
      userId: testUserId,
      autoGenerate: true
    });
    
    console.log('✅ Test Result:', result);
    
    if (result.success) {
      console.log('🎉 Approval fix is working!');
      console.log('Article ID:', result.articleId);
    } else {
      console.log('❌ Approval failed:', result.message);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Instructions:
console.log('To test approval fix:');
console.log('1. Replace YOUR_PREVIEW_ID_HERE with a real pending preview ID');
console.log('2. Replace YOUR_USER_ID_HERE with your user ID');
console.log('3. Run: testApprovalFix()');